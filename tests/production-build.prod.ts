import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import type {
	BuilderOptions,
	ComponentOptions,
	Field,
	FormComponentsType,
	FormDefinition
} from '../src/lib/Utils/types';
import {
	allComponentNames,
	allComponentsFormDefinition,
	cloneFixture
} from './fixtures/definitions';

type DistModule = { default?: any; [key: string]: any };

const distSvelteModules = import.meta.glob('../dist/src/**/*.svelte', {
	eager: true
}) as Record<string, DistModule>;
const distJsModules = import.meta.glob('../dist/src/**/*.js', {
	eager: true
}) as Record<string, DistModule>;
const distModules = { ...distSvelteModules, ...distJsModules };

function getDistModule(relativePath: string): DistModule {
	const module = Object.entries(distModules).find(([modulePath]) =>
		modulePath.endsWith(`/dist/${relativePath}`)
	)?.[1];
	if (!module) {
		throw new Error(`Production build is missing module: ${relativePath}`);
	}
	return module;
}

const FormBuilder = getDistModule('src/FormBuilder.svelte').default;
const Table = getDistModule('src/Components/Table.svelte').default;
const { DefinitionManager } = getDistModule('src/lib/DefinitionManager.js');
const {
	allFields,
	componentInstances,
	componentsLoaded,
	conditionManager,
	formMounted,
	importedComponents,
	mainDefinition,
	mobilePanel,
	numFormsMounted,
	optionsProcessorStore,
	opts,
	reloadConditions,
	selectedField,
	setComponentSelectionCategory,
	showPropertyPanel,
	tabPropertiesOpen,
	view
} = getDistModule('src/Utils/store.js');

vi.mock('@tinymce/tinymce-svelte', async () => ({
	default: (await import('./TinyMceStub.svelte')).default
}));

vi.mock('svelecte', async () => ({
	default: (await import('./SvelecteStub.svelte')).default
}));

vi.mock('signature_pad', () => {
	class FakeSignaturePad {
		canvas: HTMLCanvasElement;
		options: unknown;
		listeners: Record<string, Array<(...args: any[]) => void>> = {};
		data: unknown[] = [];
		isEmptyResult = true;
		enabled = true;

		constructor(canvas: HTMLCanvasElement, options: unknown) {
			this.canvas = canvas;
			this.options = options;
		}

		addEventListener(name: string, callback: (...args: any[]) => void) {
			this.listeners[name] = [...(this.listeners[name] ?? []), callback];
		}

		on() {
			this.enabled = true;
		}

		off() {
			this.enabled = false;
		}

		clear() {
			this.data = [];
			this.isEmptyResult = true;
		}

		toData() {
			return this.data;
		}

		isEmpty() {
			return this.isEmptyResult;
		}
	}

	return { default: FakeSignaturePad };
});

vi.mock('tabulator-tables', () => {
	class FakeTabulator {
		private handlers: Record<string, Array<(...args: any[]) => void>> = {};
		private columns: any[] = [];
		private data: any[] = [];
		destroyed = false;

		constructor(_element: HTMLElement, options: any) {
			this.columns = (options?.columns ?? []).map((column: any) => ({ ...column }));
			this.data = Array.isArray(options?.data) ? options.data.map((row: any) => ({ ...row })) : [];
			queueMicrotask(() => this.emit('tableBuilt'));
		}

		on(event: string, callback: (...args: any[]) => void) {
			this.handlers[event] = [...(this.handlers[event] ?? []), callback];
			return this;
		}

		private emit(event: string, ...args: any[]) {
			for (const callback of this.handlers[event] ?? []) {
				callback(...args);
			}
		}

		private makeColumnComponent(definition: any) {
			return {
				getDefinition: () => ({ ...definition }),
				delete: () => {
					this.columns = this.columns.filter((column) => column !== definition);
					return Promise.resolve();
				},
				updateDefinition: (patch: Record<string, unknown>) => {
					const next = { ...definition, ...patch };
					const index = this.columns.indexOf(definition);
					if (index >= 0) {
						this.columns = this.columns.map((column, i) => (i === index ? next : column));
					} else {
						this.columns.push(next);
					}
					return Promise.resolve(this.makeColumnComponent(next));
				}
			};
		}

		getColumns() {
			return this.columns.map((definition) => this.makeColumnComponent(definition));
		}

		getColumnDefinitions() {
			return this.columns.map((definition) => ({ ...definition }));
		}

		addColumn(definition: any, insertBefore?: boolean, positionTarget?: any) {
			let index = this.columns.length;
			if (positionTarget?.getDefinition) {
				const targetField = positionTarget.getDefinition()?.field;
				const targetIndex = this.columns.findIndex((column) => column.field === targetField);
				if (targetIndex >= 0) {
					index = insertBefore ? targetIndex : targetIndex + 1;
				}
			}
			this.columns.splice(index, 0, { ...definition });
			return Promise.resolve(this.makeColumnComponent(this.columns[index]));
		}

		addRow(data: any) {
			this.data.push({ ...data });
			this.emit('dataChanged');
			return Promise.resolve({ getData: () => ({ ...data }) });
		}

		getData() {
			return this.data.map((row) => ({ ...row }));
		}

		setData(data: any) {
			this.data = Array.isArray(data) ? data.map((row) => ({ ...row })) : [];
			this.emit('dataChanged');
			return Promise.resolve();
		}

		getRows() {
			return this.data.map((row, index) => ({
				getData: () => ({ ...row }),
				getPosition: () => index + 1
			}));
		}

		validate() {
			return [];
		}

		redraw() {}

		destroy() {
			this.destroyed = true;
		}

		download() {}
	}

	return { TabulatorFull: FakeTabulator };
});

const productionComponents = Object.fromEntries(
	Object.entries(distSvelteModules)
		.filter(([modulePath]) => /\/src\/Components\/[^/]+\.svelte$/.test(modulePath))
		.map(([modulePath, module]) => [
			modulePath
				.split('/')
				.pop()!
				.replace(/\.svelte$/, ''),
			module.default
		])
);

function productionComponentOptions(): NonNullable<BuilderOptions['componentOptions']> {
	return allComponentNames.map((componentName) => {
		const component = productionComponents[componentName];
		if (!component) {
			throw new Error(`Production build is missing component: ${componentName}`);
		}
		return {
			componentName,
			customImport: Promise.resolve({ default: component }),
			htmlAttributes: {},
			dataAttributes: []
		} as ComponentOptions;
	});
}

function flattenToSingleTab() {
	const definitions = cloneFixture(allComponentsFormDefinition);
	return [
		{
			tab: definitions[0].tab,
			rows: definitions.flatMap((definition) => definition.rows)
		}
	];
}

beforeEach(() => {
	localStorage.clear();
	componentsLoaded.set(false);
	importedComponents.set([]);
	mainDefinition.set([]);
	componentInstances.set({});
	allFields.set([]);
	formMounted.set(false);
	numFormsMounted.set(0);
	selectedField.set(null);
	mobilePanel.set(null);
	showPropertyPanel.set(false);
	tabPropertiesOpen.set(false);
	conditionManager.set({ conditions: [] } as never);
	reloadConditions.set(false);
	setComponentSelectionCategory.set('');
	view.set('build');
	optionsProcessorStore.set({} as never);
	opts.set({ styling: {}, componentOptions: [] } as never);

	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
		scale: vi.fn()
	} as never);
});

describe('production build FormBuilder serialization', () => {
	it('registers and serializes every field type through the preview Serialize button', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: productionComponentOptions(),
			formDefinition: flattenToSingleTab()
		};
		const { container } = render(FormBuilder, { props: { options } });

		await waitFor(() => {
			expect(Object.keys(get(componentInstances))).toHaveLength(allComponentNames.length);
		});

		const previewLink = [...container.querySelectorAll('.header-link')].find(
			(button) => button.textContent?.trim() === 'Preview'
		) as HTMLButtonElement;
		expect(previewLink).toBeTruthy();
		await fireEvent.click(previewLink);
		await waitFor(() => {
			expect(get(view)).toBe('preview');
			expect(Object.keys(get(componentInstances))).toHaveLength(allComponentNames.length);
		});

		const toggleTools = container.querySelector(
			'button[aria-label="Toggle tools"]'
		) as HTMLButtonElement;
		expect(toggleTools).toBeTruthy();
		await fireEvent.click(toggleTools);

		const serializeButton = await waitFor(() => {
			const button = [...container.querySelectorAll('button')].find(
				(item) => item.textContent?.trim() === 'Serialize'
			) as HTMLButtonElement | undefined;
			expect(button).toBeTruthy();
			return button!;
		});
		await fireEvent.click(serializeButton);

		const serialized = await waitFor(() => {
			const text = container.querySelector('.content pre')?.textContent ?? '';
			expect(text).toContain('"componentName": "Table"');
			return JSON.parse(text) as Array<{
				name: string;
				componentName: FormComponentsType;
				value: unknown;
			}>;
		});

		expect(serialized).toHaveLength(allComponentNames.length);
		expect(serialized.map((entry) => entry.componentName).sort()).toEqual(
			[...allComponentNames].sort()
		);
		for (const entry of serialized) {
			expect(entry.name).toBeTruthy();
			expect(entry).toHaveProperty('value');
		}

		const byComponent = Object.fromEntries(serialized.map((entry) => [entry.componentName, entry]));
		expect(byComponent.Text).toEqual({ name: 'text-1', componentName: 'Text', value: 'Hello' });
		expect(byComponent.RichText).toEqual({
			name: 'richtext-1',
			componentName: 'RichText',
			value: '<p>Rich text</p>'
		});
		expect(byComponent.Number).toEqual({ name: 'number-1', componentName: 'Number', value: 42 });
		expect(byComponent.Select).toEqual({ name: 'select-1', componentName: 'Select', value: 'one' });
		expect(byComponent['Checkbox Group']).toEqual({
			name: 'checkbox-group-1',
			componentName: 'Checkbox Group',
			value: ['one']
		});
		expect(byComponent['Radio Group']).toEqual({
			name: 'radio-group-1',
			componentName: 'Radio Group',
			value: 'two'
		});
		expect(byComponent.Date).toEqual({
			name: 'date-1',
			componentName: 'Date',
			value: '2026-12-22'
		});
		expect(byComponent.Table).toEqual({
			name: 'table-1',
			componentName: 'Table',
			value: [{ name: 'Ada', age: 36 }]
		});
		expect(byComponent.Stars).toEqual({ name: 'stars-1', componentName: 'Stars', value: 4 });
		expect(byComponent.Signature).toEqual({
			name: 'signature-1',
			componentName: 'Signature',
			value: 'data:image/png;base64,abc'
		});
	});

	it('adds a Table, edits a column, previews, and serializes the table flow', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [
				{
					componentName: 'Table',
					customImport: Promise.resolve({ default: Table }),
					htmlAttributes: {},
					dataAttributes: []
				} as ComponentOptions
			],
			formDefinition: []
		};
		const { container } = render(FormBuilder, { props: { options } });

		const addTableButton = await waitFor(() => {
			const button = container.querySelector(
				'button[aria-label="Add Table field"]'
			) as HTMLButtonElement | null;
			expect(button).toBeTruthy();
			return button!;
		});
		await fireEvent.click(addTableButton);

		const tableField = await waitFor(() => {
			const definitions = get(mainDefinition) as FormDefinition[];
			const field = definitions
				.flatMap((item) => item.rows.flatMap((row) => row.fields))
				.find((item) => item.componentName === 'Table');
			expect(field).toBeTruthy();
			return field as Field;
		});

		const tableComponent = await waitFor(() => {
			const instances = get(componentInstances) as Record<string, any>;
			const instance = instances[tableField.htmlAttributes.id as string];
			expect(instance?.getTable).toBeTypeOf('function');
			return instance;
		});
		const tableInstance = await waitFor(() => {
			const instance = tableComponent.getTable();
			expect(instance).toBeTruthy();
			expect(instance.getColumns().length).toBeGreaterThanOrEqual(1);
			return instance;
		});

		const column = await waitFor(() => {
			const found = tableInstance
				.getColumns()
				.find((item: any) => item.getDefinition().field === 'Column 1');
			expect(found).toBeTruthy();
			return found!;
		});
		const properties = column
			.getDefinition()
			.headerMenu?.find((item: any) => item.label === 'Properties');
		expect(properties).toBeTruthy();
		properties.action(undefined, column);

		await waitFor(() => {
			expect(get(showPropertyPanel)).toBe(true);
		});
		const titleInput = await waitFor(() => {
			const label = [...container.querySelectorAll('.propertyPanel label')].find(
				(item) => item.textContent?.trim() === 'Column Title'
			);
			const forId = label?.getAttribute('for');
			const input = forId ? container.querySelector(`input[id="${forId}"]`) : null;
			expect(input).toBeTruthy();
			return input as HTMLInputElement;
		});
		await waitFor(() => {
			expect(titleInput.value).toBe('Column 1');
		});

		await fireEvent.input(titleInput, { target: { value: 'Full Name' } });
		await waitFor(() => {
			const updated = tableInstance
				.getColumnDefinitions()
				.find((item: any) => item.field === 'Column 1');
			expect(updated?.title).toBe('Full Name');
		});
		await waitFor(() => {
			const liveColumn = tableField.customAttribute?.tableOptions?.columns?.find(
				(item: any) => item.field === 'Column 1'
			);
			expect(liveColumn?.title).toBe('Full Name');
		});

		const exportedDefinition = JSON.parse(DefinitionManager.getData(0));
		const exportedTable = exportedDefinition.formDefinition[0].rows[0].fields.find(
			(item: any) => item.componentName === 'Table'
		);
		expect(
			exportedTable.customAttribute.tableOptions.columns.find(
				(item: any) => item.field === 'Column 1'
			)?.title
		).toBe('Full Name');

		await tableInstance.addRow({ 'Column 1': 'Ada' });
		await waitFor(() => {
			expect(tableField.htmlAttributes.value).toEqual([{ 'Column 1': 'Ada' }]);
		});

		const previewLink = [...container.querySelectorAll('.header-link')].find(
			(button) => button.textContent?.trim() === 'Preview'
		) as HTMLButtonElement;
		await fireEvent.click(previewLink);
		await waitFor(() => {
			expect(get(view)).toBe('preview');
			expect(Object.keys(get(componentInstances))).toContain(
				tableField.htmlAttributes.id as string
			);
		});

		const toggleTools = container.querySelector(
			'button[aria-label="Toggle tools"]'
		) as HTMLButtonElement;
		await fireEvent.click(toggleTools);
		const serializeButton = await waitFor(() => {
			const button = [...container.querySelectorAll('button')].find(
				(item) => item.textContent?.trim() === 'Serialize'
			) as HTMLButtonElement | undefined;
			expect(button).toBeTruthy();
			return button!;
		});
		await fireEvent.click(serializeButton);

		const serialized = await waitFor(() => {
			const text = container.querySelector('.content pre')?.textContent ?? '';
			expect(text).toContain('"componentName": "Table"');
			return JSON.parse(text);
		});
		expect(serialized).toEqual([
			{
				name: tableField.htmlAttributes.name,
				componentName: 'Table',
				value: [{ 'Column 1': 'Ada' }]
			}
		]);
	});
});
