import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import {
	conditionManager,
	importedComponents,
	mainDefinition,
	optionsProcessorStore,
	opts,
	selectedField,
	showPropertyPanel
} from '#lib/Utils/store';
import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
import type { Field, FormDefinition } from '#lib/Utils/types';

function field(id: string, label: string, componentName: Field['componentName'] = 'Text'): Field {
	return {
		componentName,
		htmlAttributes: { id, name: id },
		labelAttributes: { label }
	};
}

function definition(): FormDefinition[] {
	return [
		{
			tab: { id: 'tab-1', label: 'Tab One', tabOrder: 1 },
			rows: [
				{ rowID: 1, fields: [field('a', 'A'), field('b', 'B')] },
				{ rowID: 2, fields: [field('c', 'C')] }
			]
		}
	];
}

beforeEach(() => {
	vi.clearAllMocks();
	importedComponents.set([
		{
			component: {},
			componentOptions: {
				componentName: 'Text',
				htmlAttributes: { required: false, class: '' },
				dataAttributes: []
			}
		},
		{
			component: {},
			componentOptions: {
				componentName: 'Select',
				htmlAttributes: { required: false, class: '', multiple: false },
				dataAttributes: []
			}
		}
	]);
	optionsProcessorStore.set({
		ImportComponent: vi.fn().mockResolvedValue(undefined)
	} as never);
	opts.set({
		activeTabOrderValue: 1,
		confirmRemoveField: false,
		confirmRemoveTab: false
	} as never);
	mainDefinition.set(definition());
	conditionManager.set({ conditions: [] } as never);
	selectedField.set(null);
	showPropertyPanel.set(false);
});

function ids(): string[] {
	return get(mainDefinition).flatMap((d) => d.rows.flatMap((r) => r.fields.map((f) => f.htmlAttributes.id as string)));
}

describe('DefinitionManager', () => {
	it('processes a new field with defaults and attributes', () => {
		const newField: Field = { componentName: 'Text', htmlAttributes: {} };
		DefinitionManager.processField(newField);
		expect(newField.labelAttributes?.label).toBe('Text');
		expect(newField.htmlAttributes.id).toMatch(/^Text-/);
		expect(newField.htmlAttributes.name).toBe(newField.htmlAttributes.id);
		expect(newField.htmlAttributes.required).toBe(false);
	});

	it('does not give paragraphs a default label', () => {
		const paragraph: Field = { componentName: 'Paragraph', htmlAttributes: {} };
		DefinitionManager.processField(paragraph);
		expect(paragraph.labelAttributes?.label).toBe('');
	});

	it('adds a field to the bottom of a tab and emits added event', async () => {
		const onComponentAdded = vi.fn();
		opts.update((o) => ({ ...o, builderAPIEvents: { onComponentAdded } }));
		const added = await DefinitionManager.addFieldToTab('tab-1', {
			componentName: 'Text',
			htmlAttributes: {}
		});
		expect(added.htmlAttributes.id).toMatch(/^Text-/);
		expect(ids()).toContain(added.htmlAttributes.id);
		expect(get(mainDefinition)[0].rows.at(-1)?.rowID).toBe(3);
		expect(onComponentAdded).toHaveBeenCalledWith(added);
	});

	it('inserts a field at a selected position', async () => {
		const added = await DefinitionManager.addFieldToTab(
			'tab-1',
			{ componentName: 'Text', htmlAttributes: {} },
			0,
			1
		);
		expect(get(mainDefinition)[0].rows[0].fields[1]).toBe(added);
	});

	it('deletes a field and removes empty rows without disturbing other fields', () => {
		const target = get(mainDefinition)[0].rows[1].fields[0];
		const result = DefinitionManager.deleteField('tab-1', target);
		expect(result).toBe(1);
		expect(get(mainDefinition)[0].rows).toHaveLength(1);
		expect(ids()).toEqual(['a', 'b']);
	});

	it('clears selection and property panel when the selected field is deleted', () => {
		const target = get(mainDefinition)[0].rows[0].fields[0];
		selectedField.set(target);
		showPropertyPanel.set(true);
		DefinitionManager.deleteField('tab-1', target);
		expect(get(selectedField)).toBeNull();
		expect(get(showPropertyPanel)).toBe(false);
	});

	it('duplicates a field with a fresh id and deep-cloned configuration', async () => {
		const source = get(mainDefinition)[0].rows[0].fields[0];
		source.choiceConfiguration = {
			choices: [{ label: 'One', value: 'one' }]
		};
		const copy = await DefinitionManager.copyField('tab-1', source);
		expect(copy).not.toBe(source);
		expect(copy.htmlAttributes.id).not.toBe(source.htmlAttributes.id);
		expect(copy.htmlAttributes.name).toBe(copy.htmlAttributes.id);
		expect(copy.choiceConfiguration).not.toBe(source.choiceConfiguration);
		expect(copy.choiceConfiguration?.choices).not.toBe(source.choiceConfiguration?.choices);
		expect(copy.choiceConfiguration?.choices?.[0]).toEqual({ label: 'One', value: 'one' });
		expect(ids()).toEqual([source.htmlAttributes.id, copy.htmlAttributes.id, 'b', 'c']);
	});

	it('copies fields with component-specific attributes intact', async () => {
		const source = field('select-1', 'Choose', 'Select');
		source.choiceConfiguration = { choices: [{ label: 'A', value: 'a' }] };
		mainDefinition.set([
			{
				tab: { id: 'tab-1', label: 'Tab One', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source] }]
			}
		]);
		const copy = await DefinitionManager.copyField('tab-1', source);
		expect(copy.componentName).toBe('Select');
		expect(copy.labelAttributes?.label).toBe('Choose');
		expect(copy.choiceConfiguration?.choices?.[0].value).toBe('a');
		expect(copy.htmlAttributes.id).toMatch(/^Select-/);
	});

	it('reports field positions and movement boundaries', () => {
		const [a, b] = get(mainDefinition)[0].rows[0].fields;
		const c = get(mainDefinition)[0].rows[1].fields[0];
		expect(DefinitionManager.getFieldPosition('tab-1', a)).toEqual({ row: 0, field: 0 });
		expect(DefinitionManager.getFieldPosition('tab-1', c)).toEqual({ row: 1, field: 0 });
		expect(DefinitionManager.canMoveField('tab-1', a, -1)).toBe(false);
		expect(DefinitionManager.canMoveField('tab-1', a, 1)).toBe(true);
		expect(DefinitionManager.canMoveField('tab-1', b, 1)).toBe(true);
		expect(DefinitionManager.canMoveField('tab-1', c, 1)).toBe(false);
		expect(DefinitionManager.canMoveField('missing-tab', c, 1)).toBe(false);
	});

	it('moves fields left and right inside a row', () => {
		const [a] = get(mainDefinition)[0].rows[0].fields;
		expect(DefinitionManager.moveFieldByDirection('tab-1', a, 1)).toBe(true);
		expect(ids()).toEqual(['b', 'a', 'c']);
	});

	it('moves fields between rows and removes an empty source row', () => {
		const c = get(mainDefinition)[0].rows[1].fields[0];
		expect(DefinitionManager.moveFieldByDirection('tab-1', c, -1)).toBe(true);
		expect(get(mainDefinition)[0].rows).toHaveLength(1);
		expect(ids()).toEqual(['a', 'b', 'c']);
		// The last field in the only row cannot move further down.
		expect(DefinitionManager.moveFieldByDirection('tab-1', c, 1)).toBe(false);
		expect(ids()).toEqual(['a', 'b', 'c']);
	});

	it('moves a field before or after a target across rows', () => {
		const a = get(mainDefinition)[0].rows[0].fields[0];
		const c = get(mainDefinition)[0].rows[1].fields[0];
		expect(DefinitionManager.moveFieldRelative('tab-1', a, c, 'before')).toBe(true);
		expect(ids()).toEqual(['b', 'a', 'c']);
		expect(DefinitionManager.moveFieldRelative('tab-1', a, c, 'after')).toBe(true);
		expect(ids()).toEqual(['b', 'c', 'a']);
		expect(DefinitionManager.moveFieldRelative('tab-1', a, a, 'before')).toBe(false);
	});

	it('handles moving a field onto its own row and missing targets', () => {
		const [a, b] = get(mainDefinition)[0].rows[0].fields;
		expect(DefinitionManager.moveFieldRelative('tab-1', a, b, 'after')).toBe(true);
		expect(ids()).toEqual(['b', 'a', 'c']);
		expect(
			DefinitionManager.moveFieldRelative('tab-1', b, field('missing', 'Missing'), 'before')
		).toBe(false);
		expect(ids()).toEqual(['b', 'a', 'c']);
	});

	it('moves a field to a new row or existing row', () => {
		const a = get(mainDefinition)[0].rows[0].fields[0];
		DefinitionManager.moveFieldToNewRow('tab-1', a, 2);
		expect(get(mainDefinition)[0].rows[2].fields[0].htmlAttributes.id).toBe('a');
		const c = get(mainDefinition)[0].rows[1].fields[0];
		DefinitionManager.moveFieldToExistingRow('tab-1', c, 0, 0);
		expect(get(mainDefinition)[0].rows[0].fields[0].htmlAttributes.id).toBe('c');
	});

	it('serializes conditions without runtime field references', () => {
		conditionManager.set({
			conditions: [
				{
					id: 'cond-1',
					priority: 1,
					matchOn: 0,
					terms: [{ id: 'term-1', fieldName: 'a', field: field('a', 'A'), termOperator: 0 }],
					actions: []
				}
			]
		} as never);
		const data = JSON.parse(DefinitionManager.getData(0));
		expect(data.formDefinition[0].tab.id).toBe('tab-1');
		expect(data.conditions[0].terms[0].field).toBeUndefined();
		expect(data.conditions[0].terms[0].fieldName).toBe('a');
	});

	it('clears one tab or every tab and resets builder selection', () => {
		selectedField.set(get(mainDefinition)[0].rows[0].fields[0]);
		showPropertyPanel.set(true);
		DefinitionManager.clearData(get(mainDefinition)[0].tab);
		expect(get(mainDefinition)[0].rows).toEqual([]);
		expect(get(selectedField)).toBeNull();
		expect(get(showPropertyPanel)).toBe(false);

		DefinitionManager.clearData();
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(mainDefinition)[0].rows).toEqual([]);
	});

	it('finds field info and visits all fields', () => {
		const info = DefinitionManager.getFieldInfo({ id: 'b' });
		expect(info?.field.htmlAttributes.id).toBe('b');
		expect(info?.row).toBe(0);
		expect(info?.fieldIndex).toBe(1);
		expect(info?.tab.id).toBe('tab-1');
		const visited: string[] = [];
		DefinitionManager.visitAllFields((f) => visited.push(f.htmlAttributes.id as string));
		expect(visited).toEqual(['a', 'b', 'c']);
	});
});

describe('BuilderAPI', () => {
	it('delegates field operations to DefinitionManager', async () => {
		const added = await BuilderAPI.addFieldToTab('tab-1', {
			componentName: 'Text',
			htmlAttributes: {}
		});
		expect(BuilderAPI.getFieldComponent(added)?.componentOptions.componentName).toBe('Text');
		expect(BuilderAPI.getActiveTabDefinition().tab?.id).toBe('tab-1');
		const copied = await BuilderAPI.copyField('tab-1', added);
		expect(copied.htmlAttributes.id).not.toBe(added.htmlAttributes.id);
		expect(BuilderAPI.moveFieldToNewRow('tab-1', copied, 0)).toBeUndefined();
		expect(ids()[0]).toBe(copied.htmlAttributes.id);
		BuilderAPI.deleteField('tab-1', added);
		expect(ids()).not.toContain(added.htmlAttributes.id);
		expect(BuilderAPI.validate()).toEqual([]);
	});
});
