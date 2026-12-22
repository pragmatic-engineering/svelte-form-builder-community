import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { OptionsProcessor } from '#lib/lib/OptionsProcessor';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import { RenderManager } from '#lib/lib/RenderManager';
import { RenderAPI } from '#lib/lib/API/RenderAPI';
import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
import {
	allFields,
	componentInstances,
	componentsLoaded,
	conditionManager,
	importedComponents,
	mainDefinition,
	optionsProcessorStore,
	opts,
	reloadConditions,
	selectedField,
	showPropertyPanel,
	view
} from '#lib/Utils/store';
import { FormComponents } from '#lib/Utils/types';
import type { BuilderOptions, Field, FormDefinition } from '#lib/Utils/types';
import {
	allComponentsFormDefinition,
	cloneFixture,
	conditionFixture,
	conditionsFormDefinition,
	createComponentOptions,
	minimalFormDefinition
} from './fixtures/definitions';

function resetStores() {
	localStorage.clear();
	allFields.set([]);
	componentInstances.set({});
	componentsLoaded.set(false);
	conditionManager.set({ conditions: [] } as never);
	importedComponents.set([]);
	mainDefinition.set([]);
	optionsProcessorStore.set({} as never);
	opts.set({} as never);
	reloadConditions.set(false);
	selectedField.set(null);
	showPropertyPanel.set(false);
	view.set('build');
}

async function createProcessor(initial: Partial<BuilderOptions> = {}): Promise<OptionsProcessor> {
	const options: BuilderOptions = {
		activeTabOrderValue: 1,
		enableTabs: true,
		componentOptions: createComponentOptions(),
		...initial,
		formDefinition: initial.formDefinition ?? []
	};
	OptionsProcessor.loadDefaults(options);
	const processor = new OptionsProcessor(get(opts));
	optionsProcessorStore.set(processor);
	await processor.init();
	return processor;
}

function allFieldsInStore(): Field[] {
	return get(mainDefinition).flatMap((definition) =>
		definition.rows.flatMap((row) => row.fields)
	);
}

function syncConditionManagerFromOptions() {
	const conditions = get(opts).conditions;
	conditionManager.set({
		conditions: conditions ? cloneFixture(conditions) : []
	} as never);
}

beforeEach(() => {
	vi.clearAllMocks();
	resetStores();
});

describe('OptionsProcessor definition import', () => {
	it('imports a minimal JSON definition, applies component defaults, and does not mutate the input', async () => {
		const processor = await createProcessor();
		const fixture = cloneFixture(minimalFormDefinition);
		const snapshot = JSON.stringify(fixture);

		await processor.ReLoadDefinition({ formDefinition: fixture });

		const definitions = get(mainDefinition);
		expect(definitions).toHaveLength(1);
		expect(definitions[0].tab?.id).toBe('main');
		expect(definitions[0].tab?.label).toBe('Main');
		expect(definitions[0].tab?.dataAttributes).toEqual([
			{ name: 'tab-custom', value: 'tab-value' }
		]);
		const fields = definitions[0].rows.flatMap((row) => row.fields);
		expect(fields).toHaveLength(3);

		const firstName = fields[0];
		expect(firstName.htmlAttributes.id).toBe('first-name');
		expect(firstName.htmlAttributes.name).toBe('first-name');
		expect(firstName.htmlAttributes.value).toBe('Ada');
		expect(firstName.htmlAttributes.required).toBe(true);
		expect(firstName.htmlAttributes.placeholder).toBe('Enter name');
		expect(firstName.defaultValue).toBe('Ada');
		expect(firstName.tooltipAttributes).toEqual({ text: 'Your first name', position: 'up' });

		const age = fields[1];
		expect(age.componentName).toBe('Number');
		expect(age.htmlAttributes.value).toBe(36);
		expect(age.htmlAttributes.min).toBe(0);
		expect(age.htmlAttributes.max).toBe(120);
		expect(age.htmlAttributes.step).toBe(1);
		expect(age.htmlAttributes.required).toBe(false);

		// A field without optional attributes gets the component defaults.
		const minimal = fields[2];
		expect(minimal.componentName).toBe('Text');
		expect(minimal.htmlAttributes.id).toBe('minimal-text');
		expect(minimal.htmlAttributes.required).toBe(false);
		expect(minimal.htmlAttributes.class).toBe('');

		expect(JSON.stringify(fixture)).toBe(snapshot);
		expect(get(reloadConditions)).toBe(false);
		expect(get(importedComponents).map((item) => item.componentOptions.componentName)).toEqual(
			expect.arrayContaining(['Text', 'Number'])
		);
	});

	it('imports a definition containing every form component across multiple tabs', async () => {
		const processor = await createProcessor();
		const fixture = cloneFixture(allComponentsFormDefinition);
		const snapshot = JSON.stringify(fixture);

		await processor.ReLoadDefinition({
			formDefinition: fixture,
			conditions: cloneFixture(conditionFixture)
		});

		const definitions = get(mainDefinition);
		expect(definitions).toHaveLength(2);
		expect(definitions.map((definition) => definition.tab?.label)).toEqual(['Main', 'Advanced']);
		const fields = allFieldsInStore();
		expect(fields).toHaveLength(FormComponents.length);
		expect(new Set(fields.map((field) => field.componentName))).toEqual(new Set(FormComponents));
		for (const field of fields) {
			expect(field.htmlAttributes.id).toBeTruthy();
			expect(field.htmlAttributes.name).toBeTruthy();
		}
		expect(new Set(fields.map((field) => field.htmlAttributes.id)).size).toBe(FormComponents.length);

		const table = fields.find((field) => field.componentName === 'Table')!;
		expect(table.dataAttributes?.map((attribute) => attribute.name)).toEqual(
			expect.arrayContaining(['theme', 'confirmDeleteColumn', 'canAddRows', 'minRequiredRows'])
		);
		expect(table.htmlAttributes.value).toEqual([{ name: 'Ada', age: 36 }]);

		const select = fields.find((field) => field.componentName === 'Select')!;
		expect(select.choiceConfiguration?.choices?.map((choice) => choice.value)).toEqual([
			'one',
			'two'
		]);
		const matrix = fields.find((field) => field.componentName === 'Matrix')!;
		expect(matrix.customAttribute.rows.choices[0].value).toBe('row1');

		expect(JSON.stringify(fixture)).toBe(snapshot);
		expect(get(reloadConditions)).toBe(true);
		expect(get(opts).conditions).toEqual(conditionFixture);
		expect(get(opts).conditions).not.toBe(conditionFixture);
	});

	it('processes an initial all-components definition through init()', async () => {
		const fixture = cloneFixture(allComponentsFormDefinition);
		await createProcessor({ formDefinition: fixture });

		const fields = allFieldsInStore();
		expect(fields).toHaveLength(FormComponents.length);
		expect(new Set(fields.map((field) => field.componentName))).toEqual(new Set(FormComponents));
		expect(fields.find((field) => field.componentName === 'Number')?.htmlAttributes.required).toBe(
			true
		);
		expect(fields.find((field) => field.componentName === 'Number')?.htmlAttributes.class).toBe('');
		expect(get(componentsLoaded)).toBe(true);
	});

	it('handles empty, missing, and partial definitions safely', async () => {
		const processor = await createProcessor();
		await processor.ReLoadDefinition({ formDefinition: [] } as BuilderOptions);
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(mainDefinition)[0].tab).toEqual({
			id: 'default',
			label: 'Default',
			tabOrder: 1
		});
		expect(get(mainDefinition)[0].rows).toEqual([]);

		await processor.ReLoadDefinition({} as BuilderOptions);
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(mainDefinition)[0].tab?.id).toBe('default');

		const partial = [
			{
				tab: { id: 'partial', label: 'Partial', tabOrder: 1 }
			} as FormDefinition
		];
		await processor.ReLoadDefinition({ formDefinition: partial });
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(mainDefinition)[0].rows).toEqual([]);
		expect(get(mainDefinition)[0].tab?.id).toBe('partial');
	});

	it('reloads into the current options object and preserves unrelated options', async () => {
		const processor = await createProcessor({ toastOptions: { enabled: true, duration: 750 } });
		opts.update((current) => ({ ...current, toastOptions: { enabled: true, duration: 1200 } }));
		await processor.ReLoadDefinition({ formDefinition: cloneFixture(minimalFormDefinition) });
		expect(get(opts).toastOptions?.duration).toBe(1200);
		expect(get(mainDefinition)[0].tab?.label).toBe('Main');
	});

	it('activates an imported tab when the previous active tab is missing', async () => {
		const processor = await createProcessor({ activeTabOrderValue: 2 });
		await processor.ReLoadDefinition({ formDefinition: cloneFixture(minimalFormDefinition) });
		expect(get(opts).activeTabOrderValue).toBe(1);
		expect(get(mainDefinition)[0].tab?.tabOrder).toBe(1);
	});

	it('clears old conditions when an imported definition omits conditions', async () => {
		const processor = await createProcessor({
			formDefinition: cloneFixture(conditionsFormDefinition),
			conditions: cloneFixture(conditionFixture)
		});
		reloadConditions.set(false);
		await processor.ReLoadDefinition({ formDefinition: cloneFixture(minimalFormDefinition) });
		expect(get(opts).conditions).toBeUndefined();
		expect(get(reloadConditions)).toBe(true);
	});

	it('clones imported conditions so later runtime changes do not modify the caller object', async () => {
		const processor = await createProcessor();
		const conditions = cloneFixture(conditionFixture);
		const snapshot = JSON.stringify(conditions);
		await processor.ReLoadDefinition({
			formDefinition: cloneFixture(conditionsFormDefinition),
			conditions
		});
		const stored = get(opts).conditions!;
		expect(stored).not.toBe(conditions);
		expect(stored[0].terms[0]).not.toBe(conditions[0].terms[0]);
		stored[0].terms[0].field = allFieldsInStore()[0];
		expect(JSON.stringify(conditions)).toBe(snapshot);
	});
});

describe('DefinitionManager export and roundtrip', () => {
	it('exports all imported fields, tabs, options, and conditions', async () => {
		const processor = await createProcessor();
		await processor.ReLoadDefinition({
			formDefinition: cloneFixture(allComponentsFormDefinition),
			conditions: cloneFixture(conditionFixture)
		});
		syncConditionManagerFromOptions();

		const exported = JSON.parse(DefinitionManager.getData(2));
		expect(exported.formDefinition).toHaveLength(2);
		expect(exported.formDefinition[0].tab.id).toBe('all-main');
		expect(exported.formDefinition[1].tab.id).toBe('all-advanced');
		const fields = exported.formDefinition.flatMap((definition: FormDefinition) =>
			definition.rows.flatMap((row) => row.fields)
		) as Field[];
		expect(fields).toHaveLength(FormComponents.length);

		const richText = fields.find((field) => field.componentName === 'RichText')!;
		expect(richText.htmlAttributes.value).toBe('<p>Rich text</p>');
		expect(richText.customAttribute).toEqual({ note: 'rich' });
		const checkbox = fields.find((field) => field.componentName === 'Checkbox Group')!;
		expect(checkbox.htmlAttributes.value).toEqual(['one']);
		expect(checkbox.choiceConfiguration?.inline).toBe(true);
		const table = fields.find((field) => field.componentName === 'Table')!;
		expect(table.htmlAttributes.value).toEqual([{ name: 'Ada', age: 36 }]);
		expect(table.customAttribute.tableOptions.columns).toHaveLength(2);
		const stars = fields.find((field) => field.componentName === 'Stars')!;
		expect(stars.htmlAttributes.value).toBe(4);

		expect(exported.conditions).toEqual(conditionFixture);
		for (const condition of exported.conditions) {
			for (const term of condition.terms) {
				expect(term.field).toBeUndefined();
			}
		}
		expect(BuilderAPI.getDefinitionData(0)).toBe(DefinitionManager.getData(0));
		expect(DefinitionManager.getData(0)).toBe(JSON.stringify(exported));
	});

	it('can re-import exported JSON and export the same definition again', async () => {
		const first = await createProcessor();
		await first.ReLoadDefinition({
			formDefinition: cloneFixture(allComponentsFormDefinition),
			conditions: cloneFixture(conditionFixture)
		});
		syncConditionManagerFromOptions();
		const firstExport = JSON.parse(DefinitionManager.getData(0));

		resetStores();
		const second = await createProcessor();
		await second.ReLoadDefinition({
			formDefinition: firstExport.formDefinition,
			conditions: firstExport.conditions
		});
		syncConditionManagerFromOptions();
		const secondExport = JSON.parse(DefinitionManager.getData(0));

		expect(secondExport).toEqual(firstExport);
		expect(secondExport.formDefinition).toHaveLength(2);
		expect(secondExport.conditions).toHaveLength(conditionFixture.length);
	});

	it('exports Table custom form definition data without modifying live state', async () => {
		const processor = await createProcessor();
		await processor.ReLoadDefinition({
			formDefinition: cloneFixture(allComponentsFormDefinition)
		});
		const tableField = allFieldsInStore().find((field) => field.componentName === 'Table')!;
		const customTable = cloneFixture(tableField);
		customTable.htmlAttributes.value = [{ name: 'Grace', age: 40 }];
		customTable.customAttribute.tableOptions.columns = [
			{ title: 'Name', field: 'name', editor: 'input' },
			{ title: 'Age', field: 'age', editor: 'number' },
			{ title: 'City', field: 'city', editor: 'input' }
		];
		const customTableRows = [{ name: 'Grace', age: 40 }];
		componentInstances.set({
			'table-1': {
				$set: vi.fn(),
				customFormDefinitionSerialization: () => customTable,
				customUserInputSerialization: () => customTableRows
			}
		} as never);

		const exported = JSON.parse(DefinitionManager.getData(2));
		const exportedTable = exported.formDefinition
			.flatMap((definition: FormDefinition) =>
				definition.rows.flatMap((row) => row.fields)
			)
			.find((field: Field) => field.htmlAttributes.id === 'table-1');
		expect(exportedTable.htmlAttributes.value).toEqual(customTableRows);
		expect(exportedTable.customAttribute.tableOptions.columns).toHaveLength(3);

		// Live state stays unchanged.
		expect(tableField.htmlAttributes.value).toEqual([{ name: 'Ada', age: 36 }]);
		expect(tableField.customAttribute.tableOptions.columns).toHaveLength(2);

		// Render serialization uses the same Table custom input serializer.
		expect(JSON.parse(await RenderAPI.getData())).toEqual([
			{ name: 'table-1', componentName: 'Table', value: customTableRows }
		]);
		expect(await RenderManager.serialize()).toBe(JSON.stringify([
			{ name: 'table-1', componentName: 'Table', value: customTableRows }
		]));
	});
});
