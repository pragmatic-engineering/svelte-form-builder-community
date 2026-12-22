import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import FormBuilder from '#lib/FormBuilder.svelte';
import Table from '#lib/Components/Table.svelte';
import { RenderManager } from '#lib/lib/RenderManager';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import TableColumnSpecific, {
	cleanColumnTitle
} from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/Table/TableColumnSpecific.svelte';
import {
	allFields,
	componentInstances,
	componentsLoaded,
	conditionManager,
	formMounted,
	importedComponents,
	mainDefinition,
	mobilePanel,
	numFormsMounted,
	opts,
	selectedField,
	showPropertyPanel,
	view
} from '#lib/Utils/store';
import type { BuilderOptions, ComponentOptions, Field, FormTab } from '#lib/Utils/types';

vi.mock('tabulator-tables', () => {
	class FakeTabulator {
		private handlers: Record<string, Array<(...args: any[]) => void>> = {};
		private columns: any[] = [];
		private data: any[] = [];
		destroyed = false;

		constructor(_element: HTMLElement, options: any) {
			this.columns = (options?.columns ?? []).map((column: any) => ({ ...column }));
			this.data = Array.isArray(options?.data)
				? options.data.map((row: any) => ({ ...row }))
				: [];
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
			const table = this;
			const component: any = {
				getDefinition: () => ({ ...definition }),
				delete: () => {
					table.columns = table.columns.filter((column) => column !== definition);
					return Promise.resolve();
				},
				updateDefinition: (patch: Record<string, unknown>) => {
					const next = { ...definition, ...patch };
					const index = table.columns.indexOf(definition);
					if (index >= 0) {
						table.columns = table.columns.map((column, i) => (i === index ? next : column));
					} else {
						table.columns.push(next);
					}
					return Promise.resolve(table.makeColumnComponent(next));
				}
			};
			return component;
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

const componentOptions = { componentName: 'Table' } as ComponentOptions;
const tab = { id: 'tab-1', label: 'Main', tabOrder: 1 } as FormTab;

function tableField(overrides: Partial<Field> = {}): Field {
	return {
		componentName: 'Table',
		htmlAttributes: { id: 'table-1', name: 'table-1', value: [] },
		labelAttributes: { label: 'Items' },
		customAttribute: {
			tableOptions: {
				columns: [
					{ title: 'Name', field: 'name', editor: 'input' },
					{ title: 'Quantity', field: 'quantity', editor: 'number' }
				]
			}
		},
		dataAttributes: [
			{ label: 'Users can Add Rows', name: 'canAddRows', value: true },
			{ label: 'Users can Delete Rows', name: 'canDeleteRows', value: true },
			{ label: 'Allow CSV Export', name: 'canExportCSV', value: true },
			{ label: 'Require a minimum # of Rows', name: 'minRequiredRows', value: 1 }
		],
		defaultValue: [],
		...overrides
	} as Field;
}

beforeEach(() => {
	localStorage.clear();
	view.set('build');
	opts.set({ allowHtmlLabels: false, disabledHtmlAttributes: [] } as never);
	componentsLoaded.set(false);
	importedComponents.set([]);
	mainDefinition.set([]);
	componentInstances.set({});
	allFields.set([]);
	numFormsMounted.set(0);
	formMounted.set(false);
	selectedField.set(null);
	mobilePanel.set(null);
	showPropertyPanel.set(false);
	conditionManager.set({ EvaluateFieldValue: vi.fn() } as never);
});

describe('Table component', () => {
	it('syncs rows into the field and serializes table data and clean columns', async () => {
		const field = tableField();
		const { component } = render(Table, { props: { field, componentOptions, tab } });

		await waitFor(() => {
			expect(component.getTable()).toBeTruthy();
			expect(component.getTable().getColumns().length).toBeGreaterThanOrEqual(2);
		});

		await component.getTable().addRow({ name: 'Ada', quantity: 2 });

		await waitFor(() => {
			expect(field.htmlAttributes.value).toEqual([{ name: 'Ada', quantity: 2 }]);
			expect(field.defaultValue).toEqual([{ name: 'Ada', quantity: 2 }]);
		});

		expect(component.customUserInputSerialization()).toEqual([{ name: 'Ada', quantity: 2 }]);

		const definition = component.customFormDefinitionSerialization();
		expect(definition.htmlAttributes.value).toEqual([{ name: 'Ada', quantity: 2 }]);
		const columns = definition.customAttribute.tableOptions.columns;
		expect(columns.map((column: { field: string }) => column.field)).toEqual(['name', 'quantity']);
		expect(columns.some((column: { tooltip?: string }) => column.tooltip === 'Delete')).toBe(false);
		expect(columns.every((column: Record<string, unknown>) => !('headerMenu' in column))).toBe(true);
	});

	it('keeps required column titles in live field data and cleans them only on export', async () => {
		const field = tableField();
		const { component } = render(Table, { props: { field, componentOptions, tab } });
		await waitFor(() => expect(component.getTable()).toBeTruthy());

		const column = component
			.getTable()
			.getColumns()
			.find((item) => item.getDefinition().field === 'name')!;
		await column.updateDefinition({
			title: 'Name <i class="required"></i>',
			validator: ['required']
		});
		component.syncFieldData();

		const liveColumn = field.customAttribute.tableOptions.columns.find(
			(item: { field: string }) => item.field === 'name'
		);
		expect(liveColumn.title).toBe('Name <i class="required"></i>');
		expect('headerMenu' in liveColumn).toBe(false);

		const exported = component.customFormDefinitionSerialization();
		const exportedColumn = exported.customAttribute.tableOptions.columns.find(
			(item: { field: string }) => item.field === 'name'
		);
		expect(exportedColumn.title).toBe('Name');
	});

	it('serializes live table rows through RenderManager in preview', async () => {
		const table = tableField();
		mainDefinition.set([{ tab, rows: [{ rowID: 1, fields: [table] }] }]);
		view.set('preview');

		const { component } = render(Table, { props: { field: table, componentOptions, tab } });
		componentInstances.set({ 'table-1': component });

		await waitFor(() => {
			expect(component.getTable()).toBeTruthy();
		});
		await component.getTable().addRow({ name: 'Ada', quantity: 2 });
		await waitFor(() => {
			expect(table.htmlAttributes.value).toEqual([{ name: 'Ada', quantity: 2 }]);
		});

		const serialized = JSON.parse(await RenderManager.serialize());
		expect(serialized).toEqual([
			{ name: 'table-1', componentName: 'Table', value: [{ name: 'Ada', quantity: 2 }] }
		]);
	});

	it('keeps existing data in preview and does not add the build-only delete column', async () => {
		view.set('preview');
		const field = tableField({
			htmlAttributes: {
				id: 'table-1',
				name: 'table-1',
				value: [{ name: 'Existing', quantity: 4 }]
			},
			defaultValue: [{ name: 'Existing', quantity: 4 }]
		});

		const { component } = render(Table, { props: { field, componentOptions, tab } });

		await waitFor(() => {
			expect(component.getTable()).toBeTruthy();
			expect(component.customUserInputSerialization()).toEqual([
				{ name: 'Existing', quantity: 4 }
			]);
		});

		expect(
			(component.getTable().getColumnDefinitions() as Array<{ tooltip?: unknown }>).some(
				(column) => column.tooltip === 'Delete'
			)
		).toBe(false);
	});

	it('handles an undefined field during teardown without throwing', async () => {
		const field = tableField();
		const { component, rerender, unmount } = render(Table, {
			props: { field, componentOptions, tab }
		});

		await waitFor(() => {
			expect(component.getTable()).toBeTruthy();
		});
		await component.getTable().addRow({ name: 'Grace', quantity: 3 });
		await waitFor(() => {
			expect(field.htmlAttributes.value).toEqual([{ name: 'Grace', quantity: 3 }]);
		});

		await rerender({ field: undefined as unknown as Field });
		expect(() => unmount()).not.toThrow();
		expect(field.htmlAttributes.value).toEqual([{ name: 'Grace', quantity: 3 }]);
	});

	it('supports reset, emptiness checks, and minimum-row validation safely', async () => {
		const field = tableField({
			htmlAttributes: {
				id: 'table-1',
				name: 'table-1',
				value: [{ name: 'Default', quantity: 1 }]
			},
			defaultValue: [{ name: 'Default', quantity: 1 }]
		});
		const { component } = render(Table, { props: { field, componentOptions, tab } });

		await waitFor(() => {
			expect(component.getTable()).toBeTruthy();
			expect(component.getTable().getRows().length).toBe(1);
		});

		component.customReset();
		await waitFor(() => {
			expect(component.customUserInputSerialization()).toEqual([
				{ name: 'Default', quantity: 1 }
			]);
		});
		expect(component.isEmpty()).toBe(false);
		expect(component.isFilled()).toBe(true);
		const validationResult = component.validateUserInput();
		const validationErrors = Array.isArray(validationResult)
			? validationResult.flatMap((result) => result.errors)
			: (validationResult?.errors ?? []);
		expect(validationErrors).toEqual([]);
	});

	it('returns valid empty data before Tabulator is ready and after unmount', async () => {
		const field = tableField({ htmlAttributes: { id: 'table-1', name: 'table-1' } });
		const { component, unmount } = render(Table, {
			props: { field, componentOptions, tab }
		});

		expect(component.customUserInputSerialization()).toEqual([]);
		const definition = component.customFormDefinitionSerialization();
		expect(definition.htmlAttributes.value).toEqual([]);
		expect(definition.customAttribute.tableOptions.columns).toHaveLength(2);

		await waitFor(() => expect(component.getTable()).toBeTruthy());
		expect(() => unmount()).not.toThrow();
		expect(() => component.customFormDefinitionSerialization()).not.toThrow();
		const afterUnmount = component.customFormDefinitionSerialization();
		expect(afterUnmount.htmlAttributes.value).toEqual([]);
		expect(afterUnmount.customAttribute.tableOptions.columns).toHaveLength(2);
	});

	it('removes a Table from the FormBuilder without throwing', async () => {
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
				}
			],
			formDefinition: [
				{
					tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
					rows: [
						{
							rowID: 1,
							fields: [tableField()]
						}
					]
				}
			]
		};

		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="table-1"]')).toBeTruthy();
		});

		await fireEvent.click(container.querySelector('[data-sfb-field-id="table-1"]')!);
		await waitFor(() => {
			expect(get(selectedField)?.htmlAttributes.id).toBe('table-1');
		});

		const deleteButton = container.querySelector(
			'.svelte-fb-mobile-dock button[aria-label="Delete field"]'
		) as HTMLButtonElement;
		await fireEvent.click(deleteButton);

		await waitFor(() => {
			expect(get(mainDefinition)[0].rows).toHaveLength(0);
			expect(container.querySelector('[data-sfb-field-id="table-1"]')).toBeNull();
		});
	});
});

describe('FormBuilder Table end-to-end', () => {
	it('adds a Table, edits a column, previews, and clicks Serialize', async () => {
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
				}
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
			const field = get(mainDefinition)
				.flatMap((item) => item.rows.flatMap((row) => row.fields))
				.find((item) => item.componentName === 'Table');
			expect(field).toBeTruthy();
			return field!;
		});

		const tableComponent = await waitFor(() => {
			const instance = get(componentInstances)[tableField.htmlAttributes.id as string] as any;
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
			const input = forId
				? container.querySelector(`input[id="${forId}"]`)
				: null;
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

describe('Table column property panel', () => {
	it('cleans column titles safely including missing titles', () => {
		expect(
			cleanColumnTitle({
				title: 'Name <i class="required"></i>',
				field: 'name'
			} as never)
		).toBe('Name');
		expect(cleanColumnTitle(undefined)).toBe('');
		expect(cleanColumnTitle({ field: 'empty' } as never)).toBe('');
	});

	it('mounts without a Table instance or selected column', () => {
		const field = tableField();
		componentInstances.set({});
		expect(() => render(TableColumnSpecific, { props: { field } })).not.toThrow();

		componentInstances.set({
			'table-1': {
				getSelectedColumn: () => undefined,
				setSelectedColumn: vi.fn()
			} as never
		});
		expect(() => render(TableColumnSpecific, { props: { field } })).not.toThrow();
	});

	it('updates a selected column definition through its property panel', async () => {
		const field = tableField();
		const original = {
			title: 'Name',
			field: 'name',
			editor: 'input',
			editable: true,
			validator: []
		};
		let definition = { ...original };
		const column = {
			getDefinition: () => ({ ...definition }),
			updateDefinition: vi.fn(async (patch: Record<string, unknown>) => {
				definition = { ...definition, ...patch };
				return column;
			})
		};
		const setSelectedColumn = vi.fn();
		componentInstances.set({
			'table-1': {
				getSelectedColumn: () => column,
				setSelectedColumn
			} as never
		});

		const { container } = render(TableColumnSpecific, { props: { field } });
		const titleInput = [...container.querySelectorAll('input[type="text"]')].find(
			(input) => input.id === [...container.querySelectorAll('label')].find((label) => label.textContent?.trim() === 'Column Title')?.getAttribute('for')
		) as HTMLInputElement | undefined;
		expect(titleInput).toBeTruthy();
		await waitFor(() => expect(titleInput!.value).toBe('Name'));

		const { fireEvent } = await import('@testing-library/svelte');
		await fireEvent.input(titleInput!, { target: { value: 'Full Name' } });
		await waitFor(() => {
			expect(column.updateDefinition).toHaveBeenCalled();
			expect(definition.title).toBe('Full Name');
		});
	});
});
