import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import type {
	BuilderOptions,
	ComponentOptions,
	Condition,
	ConditionAction,
	ConditionTerm,
	Field,
	FormComponentsType,
	FormDefinition
} from '../src/lib/Utils/types';
import { ConditionActionOption, ConditionMatchOn, TermOperator } from '../src/lib/Utils/types';
import { validConditionComponents } from '../src/lib/Conditions/UI/ConditionUITypes';
import { allComponentNames } from './fixtures/definitions';

vi.mock('@tinymce/tinymce-svelte', async () => ({
	default: (await import('./TinyMceStub.svelte')).default
}));

vi.mock('svelecte', async () => ({
	default: (await import('./SvelecteStub.svelte')).default
}));

vi.mock('signature_pad', () => {
	const instances: FakeSignaturePad[] = [];

	class FakeSignaturePad {
		listeners: Record<string, Array<(...args: any[]) => void>> = {};
		data: unknown[] = [];
		isEmptyResult = true;
		enabled = true;

		constructor() {
			instances.push(this);
		}

		addEventListener(name: string, callback: (...args: any[]) => void) {
			this.listeners[name] = [...(this.listeners[name] ?? []), callback];
		}

		emit(name: string, ...args: any[]) {
			for (const callback of this.listeners[name] ?? []) {
				callback(...args);
			}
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

	(globalThis as any).__ConditionSignaturePads = instances;
	return { default: FakeSignaturePad };
});

vi.mock('tabulator-tables', () => {
	const instances: FakeTabulator[] = [];

	class FakeTabulator {
		private handlers: Record<string, Array<(...args: any[]) => void>> = {};
		private columns: any[] = [];
		private data: any[] = [];

		constructor(_element: HTMLElement, options: any) {
			this.columns = (options?.columns ?? []).map((column: any) => ({ ...column }));
			this.data = Array.isArray(options?.data) ? options.data.map((row: any) => ({ ...row })) : [];
			instances.push(this);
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
				delete: () => Promise.resolve(),
				updateDefinition: (patch: Record<string, unknown>) => {
					const next = { ...definition, ...patch };
					this.columns = this.columns.map((column) => (column === definition ? next : column));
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

		addColumn(definition: any) {
			this.columns.push({ ...definition });
			return Promise.resolve(this.makeColumnComponent(this.columns[this.columns.length - 1]));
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

		destroy() {}

		download() {}
	}

	(globalThis as any).__ConditionTabulators = instances;
	return { TabulatorFull: FakeTabulator };
});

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
const {
	allFields,
	componentsLoaded,
	componentInstances,
	conditionManager,
	fieldRenderVersions,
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
const { getToastRegistry, toast } = getDistModule('src/toast.js');

function makeField(
	id: string,
	componentName: FormComponentsType = 'Text',
	value: unknown = '',
	extra: Partial<Field> = {}
): Field {
	const { htmlAttributes: attributeOverrides, ...rest } = extra;
	return {
		componentName,
		labelAttributes: { label: id },
		dataAttributes: [],
		...rest,
		htmlAttributes: {
			id,
			name: id,
			value,
			...(attributeOverrides ?? {})
		}
	} as Field;
}

function makeAction(
	action: ConditionActionOption,
	objectNames: string[] = ['target'],
	extra: Partial<ConditionAction> = {}
): ConditionAction {
	return {
		id: `action-${action}`,
		action,
		objectNames,
		...extra
	};
}

function makeFillCondition(
	action: ConditionAction,
	terms: ConditionTerm[] = [
		{ id: 'date-filled', fieldName: 'date', termOperator: TermOperator.IsFilled }
	]
): Condition {
	return {
		id: 'condition-1',
		priority: 1,
		matchOn: ConditionMatchOn.All,
		terms,
		actions: [action]
	};
}

function componentOptions(): NonNullable<BuilderOptions['componentOptions']> {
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

function singleTab(fields: Field[]): FormDefinition[] {
	return [
		{
			tab: { id: 'main', label: 'Main', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
}

function twoTabs(fields: Field[], reviewFields: Field[]): FormDefinition[] {
	return [
		{
			tab: { id: 'main', label: 'Main', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		},
		{
			tab: { id: 'review', label: 'Review', tabOrder: 2 },
			rows: [{ rowID: 1, fields: reviewFields }]
		}
	];
}

async function renderWithCondition(
	fields: Field[],
	condition: Condition | Condition[],
	options: {
		tabs?: FormDefinition[];
		activeTabOrderValue?: number;
		waitForId?: string;
	} = {}
) {
	const conditions = Array.isArray(condition) ? condition : [condition];
	const builderOptions: Partial<BuilderOptions> = {
		activeTabOrderValue: options.activeTabOrderValue ?? 1,
		confirmRemoveField: false,
		confirmRemoveTab: false,
		disabledViews: { conditions: true },
		componentOptions: componentOptions(),
		formDefinition: options.tabs ?? singleTab(fields),
		conditions,
		view: 'preview'
	};
	const { container } = render(FormBuilder, { props: { options: builderOptions } });
	await waitFor(() => {
		expect(container.querySelector(`#${options.waitForId ?? 'date'}`)).toBeTruthy();
		expect((get(conditionManager) as { conditions: unknown[] }).conditions).toHaveLength(
			conditions.length
		);
	});
	return { container };
}

async function setDate(container: HTMLElement, value: string) {
	const input = container.querySelector('#date') as HTMLInputElement;
	expect(input).toBeTruthy();
	await fireEvent.input(input, { target: { value } });
}

function getField(id: string): Field {
	const definitions = get(mainDefinition) as FormDefinition[];
	const fields = definitions.flatMap((definition: FormDefinition) =>
		definition.rows.flatMap((row) => row.fields)
	);
	const field = fields.find((item: Field) => item.htmlAttributes?.id === id);
	if (!field) {
		throw new Error(`Missing field: ${id}`);
	}
	return field;
}

beforeEach(() => {
	localStorage.clear();
	allFields.set([]);
	componentsLoaded.set(false);
	componentInstances.set({});
	conditionManager.set({ conditions: [] } as never);
	fieldRenderVersions.set({});
	formMounted.set(false);
	importedComponents.set([]);
	mainDefinition.set([]);
	mobilePanel.set(null);
	numFormsMounted.set(0);
	optionsProcessorStore.set({} as never);
	opts.set({ styling: {}, componentOptions: [] } as never);
	reloadConditions.set(false);
	selectedField.set(null);
	setComponentSelectionCategory.set('');
	showPropertyPanel.set(false);
	tabPropertiesOpen.set(false);
	view.set('preview');
	toast.dismiss();
	toast.configure({ enabled: true, duration: 0 });
	(globalThis as any).__ConditionSignaturePads?.splice(0);
	(globalThis as any).__ConditionTabulators?.splice(0);
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
		scale: vi.fn()
	} as never);
});

describe('production build condition actions', () => {
	it('Hide hides the target field when a Date is filled', async () => {
		const fields = [makeField('date', 'Date'), makeField('target', 'Text', 'keep')];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(makeAction(ConditionActionOption.Hide))
		);

		expect(container.querySelector('#target')).toBeTruthy();
		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').hidden).toBe(true);
			expect(getField('target').htmlAttributes.disabled).toBe(true);
			expect(getField('target').htmlAttributes.value).toBeNull();
			expect(container.querySelector('#target')).toBeNull();
		});
	});

	it('Show shows a hidden target field', async () => {
		const fields = [
			makeField('date', 'Date'),
			makeField('target', 'Text', 'keep', { hidden: true, htmlAttributes: { disabled: true } })
		];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(makeAction(ConditionActionOption.Show))
		);

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').hidden).toBe(false);
			expect(getField('target').htmlAttributes.disabled).toBe(false);
			const input = container.querySelector('#target') as HTMLInputElement | null;
			expect(input).toBeTruthy();
			expect(input?.disabled).toBe(false);
		});
	});

	it('Require requires the target field', async () => {
		const { container } = await renderWithCondition(
			[makeField('date', 'Date'), makeField('target', 'Text', 'keep')],
			makeFillCondition(makeAction(ConditionActionOption.Require))
		);
		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.required).toBe(true);
			expect(container.querySelector('#target')?.hasAttribute('required')).toBe(true);
		});
		await setDate(container, '');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.required).toBe(false);
		});
	});

	it('UnRequire removes the required state', async () => {
		const { container } = await renderWithCondition(
			[
				makeField('date', 'Date'),
				makeField('target', 'Text', 'keep', { htmlAttributes: { required: true } })
			],
			makeFillCondition(makeAction(ConditionActionOption.UnRequire))
		);
		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.required).toBe(false);
			expect(container.querySelector('#target')?.hasAttribute('required')).toBe(false);
		});
		await setDate(container, '');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.required).toBe(true);
		});
	});

	it('Disable disables the target field', async () => {
		const { container } = await renderWithCondition(
			[
				makeField('date', 'Date'),
				makeField('target', 'Text', 'keep', { htmlAttributes: { disabled: false } })
			],
			makeFillCondition(makeAction(ConditionActionOption.Disable))
		);
		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.disabled).toBe(true);
			expect((container.querySelector('#target') as HTMLInputElement).disabled).toBe(true);
		});
		await setDate(container, '');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.disabled).toBe(false);
		});
	});

	it('Enable enables the target field', async () => {
		const { container } = await renderWithCondition(
			[
				makeField('date', 'Date'),
				makeField('target', 'Text', 'keep', { htmlAttributes: { disabled: true } })
			],
			makeFillCondition(makeAction(ConditionActionOption.Enable))
		);
		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.disabled).toBe(false);
			expect((container.querySelector('#target') as HTMLInputElement).disabled).toBe(false);
		});
		await setDate(container, '');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.disabled).toBe(true);
		});
	});

	it('Clear removes the target value from the field and the input', async () => {
		const fields = [makeField('date', 'Date'), makeField('target', 'Text', 'keep')];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(makeAction(ConditionActionOption.Clear))
		);

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.value).toBe('');
			expect((container.querySelector('#target') as HTMLInputElement).value).toBe('');
		});
	});

	it('Copy copies the source value to the target and clears it on undo', async () => {
		const fields = [makeField('date', 'Date'), makeField('target', 'Text', 'keep')];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(
				makeAction(ConditionActionOption.Copy, ['date'], { targetObjectName: 'target' })
			)
		);

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.value).toBe('2026-12-22');
			expect((container.querySelector('#target') as HTMLInputElement).value).toBe('2026-12-22');
		});
		await setDate(container, '');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.value).toBe('');
			expect((container.querySelector('#target') as HTMLInputElement).value).toBe('');
		});
	});

	it('Calculation computes the target value and updates the input', async () => {
		const fields = [
			makeField('date', 'Date'),
			makeField('price', 'Number', 10),
			makeField('qty', 'Number', 3),
			makeField('total', 'Number', 99)
		];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(
				makeAction(ConditionActionOption.Calculation, ['total'], {
					targetObjectName: 'total',
					equation: '{price} * {qty}',
					decimalPlaces: 2
				})
			)
		);

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('total').htmlAttributes.value).toBe(30);
			expect((container.querySelector('#total') as HTMLInputElement).value).toBe('30');
		});
	});

	it('ShowMessage displays a toast message', async () => {
		const fields = [makeField('date', 'Date'), makeField('target', 'Text', 'keep')];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(
				makeAction(ConditionActionOption.ShowMessage, ['message-1'], {
					message: { text: 'Urgent note', type: 'warning', duration: 0 }
				})
			)
		);

		expect(getToastRegistry().items).toHaveLength(0);
		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getToastRegistry().items).toHaveLength(1);
			expect(getToastRegistry().items[0]).toMatchObject({
				message: 'Urgent note',
				type: 'warning'
			});
		});
		await waitFor(() => {
			expect(container.textContent).toContain('Urgent note');
		});
	});

	it('None does not change the target field', async () => {
		const fields = [
			makeField('date', 'Date'),
			makeField('target', 'Text', 'unchanged', {
				hidden: false,
				htmlAttributes: { disabled: false }
			})
		];
		const { container } = await renderWithCondition(
			fields,
			makeFillCondition(makeAction(ConditionActionOption.None))
		);

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('target').htmlAttributes.value).toBe('unchanged');
			expect(getField('target').hidden).toBe(false);
			expect(getField('target').htmlAttributes.disabled).toBe(false);
			expect((container.querySelector('#target') as HTMLInputElement).value).toBe('unchanged');
		});
	});

	it('ShowTab shows the target tab and its hidden fields', async () => {
		const tabs = twoTabs(
			[makeField('date', 'Date')],
			[makeField('review', 'Text', 'review value', { hidden: true })]
		);
		const { container } = await renderWithCondition(
			[],
			makeFillCondition(makeAction(ConditionActionOption.ShowTab, ['Review'])),
			{ tabs }
		);
		const reviewTab = document.getElementById('svelte-fb-tab-Review') as HTMLElement;
		expect(reviewTab).toBeTruthy();
		expect(getField('review').hidden).toBe(true);
		reviewTab.style.display = 'none';

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(getField('review').hidden).toBe(false);
			expect(reviewTab.style.display).toBe('block');
			expect(container.querySelector('#review')).toBeTruthy();
		});
	});

	it('HideTab hides the target tab and its fields', async () => {
		const tabs = twoTabs(
			[makeField('date', 'Date')],
			[makeField('review', 'Text', 'review value')]
		);
		const { container } = await renderWithCondition(
			[],
			makeFillCondition(makeAction(ConditionActionOption.HideTab, ['Review'])),
			{ tabs }
		);
		const reviewTab = document.getElementById('svelte-fb-tab-Review') as HTMLElement;
		expect(reviewTab).toBeTruthy();

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect(reviewTab.style.display).toBe('none');
			expect(getField('review').hidden).toBe(true);
			expect(getField('review').htmlAttributes.disabled).toBe(true);
			expect(container.querySelector('#review')).toBeNull();
		});
		await setDate(container, '');
		await waitFor(() => {
			expect(reviewTab.style.display).toBe('block');
			expect(getField('review').hidden).toBe(false);
			expect(container.querySelector('#review')).toBeTruthy();
		});
	});

	it('ActivateTab switches to the target tab', async () => {
		const tabs = twoTabs([makeField('date', 'Date')], [makeField('review', 'Text', 'review')]);
		const { container } = await renderWithCondition(
			[],
			makeFillCondition(makeAction(ConditionActionOption.ActivateTab, ['Review'])),
			{ tabs, activeTabOrderValue: 1 }
		);
		await waitFor(() => {
			expect(document.getElementById('svelte-fb-tab-Review')).toBeTruthy();
		});

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect((get(opts) as BuilderOptions).activeTabOrderValue).toBe(2);
			expect(document.getElementById('svelte-fb-tab-Review')?.classList.contains('active')).toBe(
				true
			);
		});
	});

	it('SkipToField activates the tab that contains the target field', async () => {
		const tabs = twoTabs([makeField('date', 'Date')], [makeField('review', 'Text', 'review')]);
		const { container } = await renderWithCondition(
			[],
			makeFillCondition(makeAction(ConditionActionOption.SkipToField, ['review'])),
			{ tabs, activeTabOrderValue: 1 }
		);
		await waitFor(() => {
			expect(document.getElementById('svelte-fb-tab-Review')).toBeTruthy();
		});

		await setDate(container, '2026-12-22');
		await waitFor(() => {
			expect((get(opts) as BuilderOptions).activeTabOrderValue).toBe(2);
		});
		await new Promise((resolve) => setTimeout(resolve, 150));
	});
});

type SimpleConditionSource = {
	componentName: FormComponentsType;
	selector: string;
	value: string;
};

const simpleConditionSources: SimpleConditionSource[] = [
	{ componentName: 'Text', selector: '#source', value: 'ready' },
	{ componentName: 'Text Area', selector: '#source', value: 'ready' },
	{ componentName: 'Number', selector: '#source', value: '5' },
	{ componentName: 'Password', selector: '#source', value: 'secret' },
	{ componentName: 'Date', selector: '#source', value: '2026-12-22' },
	{ componentName: 'DateTime', selector: '#source', value: '2026-12-22T10:30' },
	{ componentName: 'Month', selector: '#source', value: '2026-12' },
	{ componentName: 'Week', selector: '#source', value: '2026-W52' },
	{ componentName: 'Time', selector: '#source', value: '10:30' },
	{ componentName: 'Color', selector: '#source', value: '#ff0000' },
	{ componentName: 'Range', selector: '#source', value: '5' },
	{ componentName: 'Hidden', selector: '#source', value: 'secret' },
	{ componentName: 'RichText', selector: '[data-editor="tinymce"]', value: 'rich text' }
];

const sourceChoices = [
	{ label: 'One', value: 'one' },
	{ label: 'Two', value: 'two' }
];

type InteractiveConditionSource = {
	componentName: FormComponentsType;
	createField: () => Field;
	interact: (container: HTMLElement) => Promise<void>;
};

const interactiveConditionSources: InteractiveConditionSource[] = [
	{
		componentName: 'Select',
		createField: () =>
			makeField('source', 'Select', '', {
				choiceConfiguration: { choices: sourceChoices }
			}),
		interact: async (container) => {
			const select = container.querySelector('#source') as HTMLSelectElement;
			select.value = 'one';
			await fireEvent.change(select);
		}
	},
	{
		componentName: 'Checkbox Group',
		createField: () =>
			makeField('source', 'Checkbox Group', [], {
				choiceConfiguration: { choices: sourceChoices }
			}),
		interact: async (container) => {
			await fireEvent.click(container.querySelector('#source-one') as HTMLInputElement);
		}
	},
	{
		componentName: 'Radio Group',
		createField: () =>
			makeField('source', 'Radio Group', '', {
				choiceConfiguration: { choices: sourceChoices }
			}),
		interact: async (container) => {
			await fireEvent.click(container.querySelector('#source-one') as HTMLInputElement);
		}
	},
	{
		componentName: 'AutoComplete',
		createField: () =>
			makeField('source', 'AutoComplete', null, {
				choiceConfiguration: { choices: sourceChoices }
			}),
		interact: async (container) => {
			const select = container.querySelector('select[data-svelecte]') as HTMLSelectElement;
			select.value = 'one';
			await fireEvent.change(select);
		}
	},
	{
		componentName: 'Matrix',
		createField: () =>
			makeField(
				'source',
				'Matrix',
				{},
				{
					customAttribute: {
						rows: { choices: [{ label: 'Row 1', value: 'row1' }] },
						columns: { choices: [{ label: 'Column 1', value: 'col1' }] }
					}
				}
			),
		interact: async (container) => {
			await fireEvent.click(container.querySelector('input[type="radio"]') as HTMLInputElement);
		}
	},
	{
		componentName: 'File Upload',
		createField: () => makeField('source', 'File Upload', []),
		interact: async (container) => {
			const input = container.querySelector('#source') as HTMLInputElement;
			const file = new File(['hello'], 'hello.txt', { type: 'text/plain' });
			Object.defineProperty(input, 'files', {
				value: [file],
				writable: true,
				configurable: true
			});
			await fireEvent.change(input);
		}
	},
	{
		componentName: 'Signature',
		createField: () => makeField('source', 'Signature', null),
		interact: async () => {
			const pads = (globalThis as any).__ConditionSignaturePads as Array<{
				data: unknown[];
				isEmptyResult: boolean;
				emit: (name: string) => void;
			}>;
			const pad = pads[pads.length - 1];
			pad.data = [{ points: [{ x: 1, y: 2 }] }];
			pad.isEmptyResult = false;
			pad.emit('endStroke');
		}
	},
	{
		componentName: 'Stars',
		createField: () =>
			makeField('source', 'Stars', 0, {
				dataAttributes: [
					{ label: 'Star Count', name: 'countStars', value: 5 },
					{ label: 'Rating Style', name: 'ratingStep', value: '1' }
				]
			}),
		interact: async (container) => {
			const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
			slider.value = '4';
			await fireEvent.input(slider);
			await fireEvent.change(slider);
		}
	},
	{
		componentName: 'Table',
		createField: () =>
			makeField('source', 'Table', [], {
				customAttribute: {
					tableOptions: {
						columns: [{ title: 'Name', field: 'name' }]
					}
				}
			}),
		interact: async () => {
			const tables = (globalThis as any).__ConditionTabulators as Array<{
				addRow: (data: Record<string, unknown>) => Promise<unknown>;
			}>;
			await tables[tables.length - 1].addRow({ name: 'Ada' });
		}
	}
];

const displayConditionSources: FormComponentsType[] = ['Progress', 'Meter'];

function sourceFilledCondition(): Condition {
	return makeFillCondition(makeAction(ConditionActionOption.Hide), [
		{ id: 'source-filled', fieldName: 'source', termOperator: TermOperator.IsFilled }
	]);
}

describe('condition source field types', () => {
	it('covers every condition-capable field type', () => {
		const covered = [
			...simpleConditionSources.map((item) => item.componentName),
			...interactiveConditionSources.map((item) => item.componentName),
			...displayConditionSources
		];
		expect([...covered].sort()).toEqual([...validConditionComponents].sort());
	});

	describe.each(simpleConditionSources)('$componentName', ({ componentName, selector, value }) => {
		it('hides the target field when filled', async () => {
			const fields = [makeField('source', componentName), makeField('target', 'Text', 'keep')];
			const { container } = await renderWithCondition(fields, sourceFilledCondition(), {
				waitForId: 'target'
			});
			const input = container.querySelector(selector) as HTMLElement | null;
			expect(input).toBeTruthy();

			await fireEvent.input(input!, { target: { value } });
			await waitFor(() => {
				expect(getField('target').hidden).toBe(true);
				expect(container.querySelector('#target')).toBeNull();
			});
		});
	});

	describe.each(interactiveConditionSources)(
		'$componentName',
		({ componentName, createField, interact }) => {
			it('hides the target field when filled', async () => {
				const fields = [createField(), makeField('target', 'Text', 'keep')];
				const { container } = await renderWithCondition(fields, sourceFilledCondition(), {
					waitForId: 'target'
				});

				await interact(container);
				await waitFor(() => {
					expect(getField('target').hidden).toBe(true);
					expect(container.querySelector('#target')).toBeNull();
				});
			});
		}
	);

	describe.each(displayConditionSources)('$componentName', (componentName) => {
		it('hides the target field when its value is set', async () => {
			const fields = [
				makeField('trigger', 'Text'),
				makeField('source', componentName, 0, { htmlAttributes: { max: 100 } }),
				makeField('target', 'Text', 'keep')
			];
			const calculationCondition: Condition = {
				id: 'calculate-source',
				priority: 1,
				matchOn: ConditionMatchOn.All,
				terms: [
					{ id: 'trigger-filled', fieldName: 'trigger', termOperator: TermOperator.IsFilled }
				],
				actions: [
					makeAction(ConditionActionOption.Calculation, ['source'], {
						targetObjectName: 'source',
						equation: '50',
						decimalPlaces: 2
					})
				]
			};
			const { container } = await renderWithCondition(
				fields,
				[calculationCondition, sourceFilledCondition()],
				{ waitForId: 'target' }
			);

			await fireEvent.input(container.querySelector('#trigger') as HTMLInputElement, {
				target: { value: 'go' }
			});
			await waitFor(() => {
				expect(getField('source').htmlAttributes.value).toBe(50);
				expect(getField('target').hidden).toBe(true);
				expect(container.querySelector('#target')).toBeNull();
			});
		});
	});
});
