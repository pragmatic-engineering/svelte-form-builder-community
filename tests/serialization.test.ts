import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { RenderManager } from '#lib/lib/RenderManager';
import { RenderAPI } from '#lib/lib/API/RenderAPI';
import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import {
	componentInstances,
	conditionManager,
	importedComponents,
	mainDefinition,
	opts,
	selectedField,
	showPropertyPanel
} from '#lib/Utils/store';
import { ConditionActionOption, FormComponents } from '#lib/Utils/types';
import type { Condition, Field, FormDefinition } from '#lib/Utils/types';
import { cloneFixture, conditionFixture, conditionsFormDefinition } from './fixtures/definitions';

function makeField(
	componentName: Field['componentName'],
	id: string,
	value: unknown,
	extra: Partial<Field> = {}
): Field {
	return {
		componentName,
		htmlAttributes: { id, name: id, value } as Field['htmlAttributes'],
		labelAttributes: { label: componentName },
		...extra
	};
}

function singleTab(fields: Field[]): FormDefinition[] {
	return [
		{
			tab: { id: 'tab-1', label: 'Tab One', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	mainDefinition.set([]);
	componentInstances.set({});
	conditionManager.set({ conditions: [] } as never);
	importedComponents.set([]);
	opts.set({ activeTabOrderValue: 1 } as never);
	selectedField.set(null);
	showPropertyPanel.set(false);
});

describe('RenderManager serialization', () => {
	it('serializes every form component with its current value and preserves falsy values', async () => {
		const values: Partial<Record<Field['componentName'], unknown>> = {
			Button: 'Save',
			Text: 'hello',
			RichText: '<p>rich</p>',
			Matrix: { row1: 'col1' },
			Select: 'one',
			Number: 0,
			Hidden: false,
			'Text Area': 'line one\nline two',
			'Checkbox Group': ['one', 'two'],
			'Radio Group': 'two',
			Date: '2026-12-22',
			Header: 'Heading',
			Paragraph: '<p>paragraph</p>',
			Password: 'secret',
			Color: '#112233',
			'File Upload': [{ name: 'a.txt', size: 1, type: 'text/plain', base64: 'QQ==' }],
			AutoComplete: ['one'],
			Progress: 40,
			Meter: 30,
			Audio: '/media/sample.mp3',
			Video: '/media/sample.mp4',
			Range: 7,
			DateTime: '2026-12-22T10:30',
			Month: '2026-12',
			Week: '2026-W52',
			Time: '10:30',
			Link: 'https://example.com',
			Picture: '/images/pic.png',
			Canvas: '',
			Signature: 'data:image/png;base64,abc',
			Divider: null,
			Table: [{ name: 'Ada', age: 36 }],
			Stars: 4
		};

		const fields = FormComponents.map((componentName, index) =>
			makeField(componentName, `field-${index}`, values[componentName])
		);
		mainDefinition.set(singleTab(fields));
		componentInstances.set(
			Object.fromEntries(
				fields.map((field) => [
					field.htmlAttributes.id as string,
					{ $set: vi.fn() }
				])
			) as never
		);

		const serialized = JSON.parse(await RenderManager.serialize()) as Array<{
			name: string;
			componentName: string;
			value: unknown;
		}>;

		expect(serialized).toHaveLength(FormComponents.length);
		expect(serialized).toEqual(
			FormComponents.map((componentName, index) => ({
				name: `field-${index}`,
				componentName,
				value: values[componentName] ?? ''
			}))
		);
		expect(serialized.find((entry) => entry.componentName === 'Number')?.value).toBe(0);
		expect(serialized.find((entry) => entry.componentName === 'Hidden')?.value).toBe(false);
		expect(serialized.find((entry) => entry.componentName === 'Button')?.value).toBe('Save');
		expect(serialized.find((entry) => entry.componentName === 'Divider')?.value).toBe('');
	});

	it('skips disabled and unnamed fields and keeps valid JSON', async () => {
		const enabled = makeField('Text', 'enabled', 'yes', {
			htmlAttributes: { id: 'enabled', name: 'enabled', value: 'yes' }
		});
		const disabled = makeField('Text', 'disabled', 'hidden', {
			htmlAttributes: { id: 'disabled', name: 'disabled', value: 'hidden', disabled: true }
		});
		const unnamed = makeField('Text', 'unnamed', 'secret', {
			htmlAttributes: { id: 'unnamed', name: '', value: 'secret' }
		});
		const noName = {
			componentName: 'Text',
			htmlAttributes: { id: 'no-name', value: 'secret' },
			labelAttributes: { label: 'No Name' }
		} as Field;
		const fields = [enabled, disabled, unnamed, noName];
		mainDefinition.set(singleTab(fields));
		componentInstances.set(
			Object.fromEntries(
				fields.map((field) => [field.htmlAttributes.id as string, { $set: vi.fn() }])
			) as never
		);

					const raw = await RenderManager.serialize();
			expect(() => JSON.parse(raw)).not.toThrow();
		expect(JSON.parse(raw)).toEqual([{ name: 'enabled', componentName: 'Text', value: 'yes' }]);
	});

	it('prefers customGetUserData and falls back to customUserInputSerialization with async results', async () => {
		const fields = [
			makeField('Table', 'table-1', [{ old: true }]),
			makeField('RichText', 'rich-1', '<p>Fallback</p>')
		];
		mainDefinition.set(singleTab(fields));
		const customGetUserData = vi.fn().mockResolvedValue([{ name: 'Ada', age: 36 }]);
		const ignoredSerializer = vi.fn().mockResolvedValue(['should not be used']);
		const customUserInputSerialization = vi.fn().mockResolvedValue('<p>Encoded</p>');
		componentInstances.set({
			'table-1': {
				$set: vi.fn(),
				customGetUserData,
				customUserInputSerialization: ignoredSerializer
			},
			'rich-1': {
				$set: vi.fn(),
				customUserInputSerialization
			}
		} as never);

		const serialized = JSON.parse(await RenderManager.serialize());
		expect(serialized).toEqual([
			{ name: 'table-1', componentName: 'Table', value: [{ name: 'Ada', age: 36 }] },
			{ name: 'rich-1', componentName: 'RichText', value: '<p>Encoded</p>' }
		]);
		expect(customGetUserData).toHaveBeenCalledTimes(1);
		expect(ignoredSerializer).not.toHaveBeenCalled();
		expect(customUserInputSerialization).toHaveBeenCalledTimes(1);
	});

	it('supports synchronous custom serializers and treats an empty custom result as an empty value', async () => {
		const fields = [makeField('RichText', 'rich-1', 'fallback'), makeField('Table', 'table-2', [])];
		mainDefinition.set(singleTab(fields));
		componentInstances.set({
			'rich-1': {
				$set: vi.fn(),
				customUserInputSerialization: () => encodeURIComponent('<p>Hello world</p>')
			},
			'table-2': {
				$set: vi.fn(),
				customUserInputSerialization: () => undefined
			}
		} as never);

		expect(JSON.parse(await RenderManager.serialize())).toEqual([
			{
				name: 'rich-1',
				componentName: 'RichText',
				value: encodeURIComponent('<p>Hello world</p>')
			},
			{ name: 'table-2', componentName: 'Table', value: '' }
		]);
	});

	it('falls back to customGetUserData and then to field.htmlAttributes.value', async () => {
		const customField = makeField('Stars', 'stars-1', 1);
		const plainField = makeField('Text', 'text-1', 'plain');
		mainDefinition.set(singleTab([customField, plainField]));
		componentInstances.set({
			'stars-1': {
				$set: vi.fn(),
				customGetUserData: vi.fn().mockResolvedValue(5)
			},
			'text-1': { $set: vi.fn() }
		} as never);

		expect(JSON.parse(await RenderManager.serialize())).toEqual([
			{ name: 'stars-1', componentName: 'Stars', value: 5 },
			{ name: 'text-1', componentName: 'Text', value: 'plain' }
		]);
	});

	it('reflects runtime edits in serialized output and through RenderAPI', async () => {
		const field = makeField('Text', 'text-1', 'initial');
		mainDefinition.set(singleTab([field]));
		componentInstances.set({ 'text-1': { $set: vi.fn() } } as never);

		expect(JSON.parse(await RenderAPI.getData())).toEqual([
			{ name: 'text-1', componentName: 'Text', value: 'initial' }
		]);

		field.htmlAttributes.value = 'updated';
		mainDefinition.set(singleTab([field]));
		expect(JSON.parse(await RenderManager.serialize())).toEqual([
			{ name: 'text-1', componentName: 'Text', value: 'updated' }
		]);
	});

	it('returns an empty list when no component instances are mounted', async () => {
		mainDefinition.set(singleTab([makeField('Text', 'text-1', 'value')]));
		componentInstances.set({});
		expect(await RenderManager.serialize()).toBe('[]');
	});
});

describe('RenderManager field data helpers and reset', () => {
	it('reads and writes custom field data when hooks exist', async () => {
		const customField = makeField('Text', 'custom', 'stored');
		const plainField = makeField('Text', 'plain', 'stored');
		mainDefinition.set(singleTab([customField, plainField]));
		const customGetUserData = vi.fn().mockReturnValue('custom-value');
		const customSetUserData = vi.fn();
		const plainSet = vi.fn();
		componentInstances.set({
			custom: {
				$set: vi.fn(),
				customGetUserData,
				customSetUserData
			},
			plain: { $set: plainSet }
		} as never);

		expect(await RenderManager.getFieldUserData(customField)).toBe('custom-value');
		RenderManager.setFieldUserData(customField, 'next-custom');
		expect(customSetUserData).toHaveBeenCalledWith('next-custom');
		expect(customField.htmlAttributes.value).toBe('stored');

		RenderManager.setFieldUserData(plainField, 'next-plain');
		expect(plainField.htmlAttributes.value).toBe('next-plain');
		expect(plainSet).toHaveBeenCalledWith({ field: plainField });
	});

	it('does not throw when a field has no mounted component instance', () => {
		const field = makeField('Text', 'missing', 'value');
		componentInstances.set({});
		expect(RenderManager.getFieldUserData(field)).toBe('value');
		RenderManager.setFieldUserData(field, 'new-value');
		expect(field.htmlAttributes.value).toBe('new-value');
	});

	it('resets values to defaults and invokes component customReset hooks', () => {
		const field = makeField('Text', 'text-1', 'changed', { defaultValue: 'default' });
		mainDefinition.set(singleTab([field]));
		const customReset = vi.fn();
		componentInstances.set({ 'text-1': { $set: vi.fn(), customReset } } as never);

		RenderAPI.resetForm();
		expect(field.htmlAttributes.value).toBe('default');
		expect(customReset).toHaveBeenCalledTimes(1);
	});
});

describe('DefinitionManager definition snapshots', () => {
	it('exports all tabs, fields, and conditions without mutating live data', () => {
		const definitions = cloneFixture(conditionsFormDefinition);
		const runtimeField = definitions[0].rows[0].fields[0];
		const conditions = cloneFixture(conditionFixture);
		conditions[0].terms[0].field = runtimeField;
		mainDefinition.set(definitions);
		conditionManager.set({ conditions } as never);

		const raw = DefinitionManager.getData(2);
		const exported = JSON.parse(raw);

		expect(exported.formDefinition).toEqual(definitions);
		expect(exported.formDefinition).toHaveLength(2);
		expect(exported.formDefinition.flatMap((tab: FormDefinition) => tab.rows.flatMap((row) => row.fields))).toHaveLength(4);
		expect(exported.conditions).toHaveLength(conditionFixture.length);
		expect(exported.conditions[0].terms[0].field).toBeUndefined();
		expect(exported.conditions[0].terms[0].fieldName).toBe('status');
		expect(exported.conditions[0].actions[0].action).toBe(ConditionActionOption.Show);

		expect(conditions[0].terms[0].field).toBe(runtimeField);
		expect(get(mainDefinition)).toEqual(definitions);
		expect(raw).toBe(JSON.stringify(exported, undefined, 2));
		expect(DefinitionManager.getData(0)).toBe(JSON.stringify(exported));
	});

	it('returns a safe snapshot when conditions are missing or empty', () => {
		const definitions = cloneFixture(conditionsFormDefinition);
		mainDefinition.set(definitions);
		conditionManager.set({ conditions: [] } as never);
		expect(JSON.parse(DefinitionManager.getData(0)).conditions).toEqual([]);
		conditionManager.set({} as never);
		expect(JSON.parse(DefinitionManager.getData(0)).conditions).toEqual([]);
	});

	it('uses customFormDefinitionSerialization without changing the live field', () => {
		const liveField: Field = {
			componentName: 'Table',
			htmlAttributes: {
				id: 'table-custom',
				name: 'table-custom',
				value: [{ old: 1 }]
			} as Field['htmlAttributes'],
			labelAttributes: { label: 'Custom Table' },
			customAttribute: {
				tableOptions: {
					columns: [{ title: 'Old', field: 'old' }]
				}
			}
		};
		mainDefinition.set(singleTab([liveField]));
		const serializedField = cloneFixture(liveField);
		serializedField.htmlAttributes.value = [{ new: 2 }];
		serializedField.customAttribute = {
			tableOptions: {
				columns: [{ title: 'New', field: 'new' }]
			}
		};
		const customFormDefinitionSerialization = vi.fn(() => serializedField);
		componentInstances.set({
			'table-custom': {
				$set: vi.fn(),
				customFormDefinitionSerialization
			}
		} as never);

		const exported = JSON.parse(DefinitionManager.getData(2));
		expect(customFormDefinitionSerialization).toHaveBeenCalledTimes(1);
		expect(exported.formDefinition[0].rows[0].fields[0].htmlAttributes.value).toEqual([
			{ new: 2 }
		]);
		expect(exported.formDefinition[0].rows[0].fields[0].customAttribute.tableOptions.columns).toEqual([
			{ title: 'New', field: 'new' }
		]);

		expect(get(mainDefinition)[0].rows[0].fields[0].htmlAttributes.value).toEqual([{ old: 1 }]);
		expect(
			get(mainDefinition)[0].rows[0].fields[0].customAttribute.tableOptions.columns
		).toEqual([{ title: 'Old', field: 'old' }]);
	});

	it('ignores an empty custom serialization result and handles fields without ids', () => {
		const field = makeField('Table', 'table-empty', [{ row: 1 }]);
		const missingId = { componentName: 'Text' } as Field;
		mainDefinition.set(singleTab([field, missingId]));
		componentInstances.set({
			'table-empty': {
				$set: vi.fn(),
				customFormDefinitionSerialization: () => undefined as unknown as Field
			}
		} as never);

		const exported = JSON.parse(DefinitionManager.getData(0));
		expect(exported.formDefinition[0].rows[0].fields[0]).toEqual(field);
		expect(DefinitionManager.getFieldInstance(missingId)).toBeUndefined();
	});

	it('exposes the same definition through BuilderAPI', () => {
		mainDefinition.set(cloneFixture(conditionsFormDefinition));
		conditionManager.set({ conditions: [] } as never);
		expect(BuilderAPI.getDefinitionData(0)).toBe(DefinitionManager.getData(0));
		expect(DefinitionManager.getFieldComponent(makeField('Text', 'x', 'y'))).toBeUndefined();
	});
});
