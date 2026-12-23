import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActionFactory } from '#lib/Conditions/Actions/ActionFactory';
import { RenderManager } from '#lib/lib/RenderManager';
import { validateUserInputs } from '#lib/lib/Validation';
import {
	allFields,
	collapsedSections,
	componentInstances,
	conditionManager,
	importedComponents,
	mainDefinition,
	opts
} from '#lib/Utils/store';
import {
	ConditionActionOption,
	type BuilderOptions,
	type ComponentOptions,
	type ConditionAction,
	type Field,
	type FormComponentsType,
	type FormDefinition
} from '#lib/Utils/types';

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

function singleTab(fields: Field[]): FormDefinition[] {
	return [
		{
			tab: { id: 'main', label: 'Main', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
}

function setup(fields: Field[], instances: Record<string, unknown> = {}) {
	mainDefinition.set(singleTab(fields));
	allFields.set(fields);
	opts.set({ styling: {}, componentOptions: [], formDefinition: [] } as BuilderOptions);
	conditionManager.set({ conditions: [], EvaluateFieldValue: vi.fn() } as never);
	componentInstances.set(instances as never);
}

async function runAction(action: ConditionAction, field: Field) {
	const instance = ActionFactory.GetAction({
		field,
		objectName: action.objectNames?.[0] ?? 'target',
		action
	});
	expect(instance).toBeTruthy();
	await instance!.Evaluate();
	return instance!;
}

async function serialized() {
	return JSON.parse(await RenderManager.serialize());
}

function requiredValidateHook(): ComponentOptions {
	return {
		componentName: 'Text',
		disableStandardHTMLValidityCheck: true,
		validateUserInput: ({ field }) =>
			field.htmlAttributes.required && !field.htmlAttributes.value
				? { field, errors: [`${field.labelAttributes?.label} is required`] }
				: undefined
	} as ComponentOptions;
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	allFields.set([]);
	collapsedSections.set({});
	componentInstances.set({});
	conditionManager.set({ conditions: [], EvaluateFieldValue: vi.fn() } as never);
	importedComponents.set([]);
	mainDefinition.set([]);
	opts.set({ styling: {}, componentOptions: [], formDefinition: [] } as BuilderOptions);
});

describe('condition action value contract', () => {
	it('Hide clears and disables an input field, omits it from serialization, and Show does not restore the value', async () => {
		const target = makeField('target', 'Text', 'keep');
		setup([target], { target: { $set: vi.fn() } });

		const hide = await runAction(makeAction(ConditionActionOption.Hide), target);
		expect(target.hidden).toBe(true);
		expect(target.htmlAttributes.disabled).toBe(true);
		expect(target.htmlAttributes.value).toBeNull();
		expect(await serialized()).toEqual([]);

		const show = await runAction(makeAction(ConditionActionOption.Show), target);
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);
		expect(target.htmlAttributes.value).toBeNull();
		expect(await serialized()).toEqual([
			{ name: 'target', componentName: 'Text', value: '' }
		]);

		target.htmlAttributes.value = 'typed again';
		await runAction(makeAction(ConditionActionOption.Hide), target);
		expect(target.htmlAttributes.value).toBeNull();
		await runAction(makeAction(ConditionActionOption.Show), target);
		expect(target.htmlAttributes.value).toBeNull();
		expect(await serialized()).toEqual([
			{ name: 'target', componentName: 'Text', value: '' }
		]);

		hide.Undo();
		expect(target.hidden).toBe(false);
		show.Undo();
		expect(target.hidden).toBe(true);
	});

	it('Hide only hides a display field and keeps serializing it while it is enabled', async () => {
		const header = makeField('header', 'Header', 'header text');
		setup([header], { header: { $set: vi.fn() } });

		await runAction(makeAction(ConditionActionOption.Hide), header);
		expect(header.hidden).toBe(true);
		expect(header.htmlAttributes.disabled).toBeUndefined();
		expect(header.htmlAttributes.value).toBe('header text');
		expect(await serialized()).toEqual([
			{ name: 'header', componentName: 'Header', value: 'header text' }
		]);
	});

	it('Disable keeps the value, omits the field from serialization, and skips validation until Enable', async () => {
		const target = makeField('target', 'Text', 'keep', {
			htmlAttributes: { required: true }
		});
		setup([target], { target: { $set: vi.fn() } });
		importedComponents.set([
			{ component: {}, componentOptions: requiredValidateHook() }
		] as never);

		expect(validateUserInputs().flatMap((result) => result.errors)).toEqual([]);

		await runAction(makeAction(ConditionActionOption.Disable), target);
		expect(target.htmlAttributes.disabled).toBe(true);
		expect(target.htmlAttributes.value).toBe('keep');
		expect(await serialized()).toEqual([]);
		expect(validateUserInputs()).toEqual([]);

		await runAction(makeAction(ConditionActionOption.Enable), target);
		expect(target.htmlAttributes.disabled).toBe(false);
		expect(target.htmlAttributes.value).toBe('keep');
		expect(await serialized()).toEqual([
			{ name: 'target', componentName: 'Text', value: 'keep' }
		]);

		target.htmlAttributes.value = '';
		expect(validateUserInputs().flatMap((result) => result.errors)).toEqual([
			'target is required'
		]);
	});

	it('Clear applies built-in empty values, uses customClear when present, and has no undo', async () => {
		const text = makeField('text', 'Text', 'keep');
		const select = makeField('select', 'Select', 'one', {
			htmlAttributes: { checked: true }
		});
		const checkbox = makeField('checkbox', 'Checkbox Group', ['a'], {
			htmlAttributes: { checked: true }
		});
		const radio = makeField('radio', 'Radio Group', 'a', {
			htmlAttributes: { checked: true }
		});
		const custom = makeField('custom', 'CustomWidget' as FormComponentsType, 'old');
		const customClear = vi.fn(() => {
			custom.htmlAttributes.value = 'cleared by hook';
		});
		const triggerConditionChange = vi.fn();
		setup(
			[text, select, checkbox, radio, custom],
			{ custom: { customClear, triggerConditionChange } }
		);

		const textClear = await runAction(makeAction(ConditionActionOption.Clear, ['text']), text);
		expect(text.htmlAttributes.value).toBe('');
		textClear.Undo();
		expect(text.htmlAttributes.value).toBe('');

		await runAction(makeAction(ConditionActionOption.Clear, ['select']), select);
		expect(select.htmlAttributes.value).toEqual([]);
		expect(select.htmlAttributes.checked).toBe(false);

		await runAction(makeAction(ConditionActionOption.Clear, ['checkbox']), checkbox);
		expect(checkbox.htmlAttributes.value).toEqual([]);
		expect(checkbox.htmlAttributes.checked).toBe(false);

		await runAction(makeAction(ConditionActionOption.Clear, ['radio']), radio);
		expect(radio.htmlAttributes.value).toEqual([]);
		expect(radio.htmlAttributes.checked).toBe(false);

		await runAction(makeAction(ConditionActionOption.Clear, ['custom']), custom);
		expect(customClear).toHaveBeenCalledOnce();
		expect(triggerConditionChange).toHaveBeenCalledOnce();
		expect(custom.htmlAttributes.value).toBe('cleared by hook');
	});

	it('Require and UnRequire write the required flag directly and undo to the opposite action', async () => {
		const requiredField = makeField('required-field', 'Text', '', {
			htmlAttributes: { required: true }
		});
		const optionalField = makeField('optional-field', 'Text', '');
		setup([requiredField, optionalField]);

		const require = await runAction(
			makeAction(ConditionActionOption.Require, ['required-field']),
			requiredField
		);
		expect(requiredField.htmlAttributes.required).toBe(true);
		require.Undo();
		expect(requiredField.htmlAttributes.required).toBe(false);

		const unrequire = await runAction(
			makeAction(ConditionActionOption.UnRequire, ['optional-field']),
			optionalField
		);
		expect(optionalField.htmlAttributes.required).toBe(false);
		unrequire.Undo();
		expect(optionalField.htmlAttributes.required).toBe(true);
	});

	it('skips required fields inside collapsed or hidden Sections during validation', () => {
		const section = makeField('section', 'Section', '', {
			dataAttributes: [
				{ name: 'collapsible', value: true },
				{ name: 'collapsed', value: true }
			] as never
		});
		const target = makeField('target', 'Text', '', {
			htmlAttributes: { required: true }
		});
		setup([section, target], { target: { $set: vi.fn() } });
		mainDefinition.set([
			{
				tab: { id: 'main', label: 'Main', tabOrder: 1 },
				rows: [
					{ rowID: 1, fields: [section] },
					{ rowID: 2, fields: [target] }
				]
			}
		]);
		importedComponents.set([
			{ component: {}, componentOptions: requiredValidateHook() }
		] as never);

		expect(validateUserInputs()).toEqual([]);

		collapsedSections.set({ section: false });
		expect(validateUserInputs().flatMap((result) => result.errors)).toEqual([
			'target is required'
		]);

		section.hidden = true;
		expect(validateUserInputs()).toEqual([]);

		section.hidden = false;
		collapsedSections.set({ section: true });
		expect(validateUserInputs()).toEqual([]);
	});

	it('skips hidden required fields during validation and checks them again after Show', async () => {
		const target = makeField('target', 'Text', '', {
			hidden: true,
			htmlAttributes: { required: true, disabled: true }
		});
		setup([target], { target: { $set: vi.fn() } });
		importedComponents.set([
			{ component: {}, componentOptions: requiredValidateHook() }
		] as never);

		expect(validateUserInputs()).toEqual([]);

		await runAction(makeAction(ConditionActionOption.Show), target);
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);
		expect(validateUserInputs().flatMap((result) => result.errors)).toEqual([
			'target is required'
		]);
	});
});

describe('serialization contract', () => {
	it('uses disabled and name rules, maps null to an empty value, and applies custom value hooks in order', async () => {
		const values = [
			makeField('null-value', 'Text', null),
			makeField('zero-value', 'Number', 0),
			makeField('false-value', 'Hidden', false),
			makeField('empty-array', 'Checkbox Group', []),
			makeField('disabled-value', 'Text', 'secret', {
				htmlAttributes: { disabled: true }
			}),
			makeField('hidden-enabled', 'Text', 'still sent', { hidden: true }),
			makeField('unnamed', 'Text', 'skip', {
				htmlAttributes: { name: '' }
			}),
			makeField('custom-get', 'Text', 'raw'),
			makeField('custom-serialize', 'Text', 'raw2'),
			makeField('both-hooks', 'Text', 'raw3')
		];
		setup(values, {
			'null-value': {},
			'zero-value': {},
			'false-value': {},
			'empty-array': {},
			'disabled-value': {},
			'hidden-enabled': {},
			unnamed: {},
			'custom-get': { customGetUserData: () => 'custom user data' },
			'custom-serialize': { customUserInputSerialization: () => 'serialized value' },
			'both-hooks': {
				customGetUserData: () => 'get wins',
				customUserInputSerialization: () => 'serialize loses'
			}
		});

		expect(await serialized()).toEqual([
			{ name: 'null-value', componentName: 'Text', value: '' },
			{ name: 'zero-value', componentName: 'Number', value: 0 },
			{ name: 'false-value', componentName: 'Hidden', value: false },
			{ name: 'empty-array', componentName: 'Checkbox Group', value: [] },
			{ name: 'hidden-enabled', componentName: 'Text', value: 'still sent' },
			{ name: 'custom-get', componentName: 'Text', value: 'custom user data' },
			{ name: 'custom-serialize', componentName: 'Text', value: 'serialized value' },
			{ name: 'both-hooks', componentName: 'Text', value: 'get wins' }
		]);
	});

	it('omits fields that are not mounted', async () => {
		const mounted = makeField('mounted', 'Text', 'yes');
		const unmounted = makeField('unmounted', 'Text', 'no');
		setup([mounted, unmounted], { mounted: {} });
		expect(await serialized()).toEqual([
			{ name: 'mounted', componentName: 'Text', value: 'yes' }
		]);
	});

	it('keeps the serialized list empty when every field is disabled', async () => {
		const first = makeField('first', 'Text', 'a', { htmlAttributes: { disabled: true } });
		const second = makeField('second', 'Text', 'b', { htmlAttributes: { disabled: true } });
		setup([first, second], { first: {}, second: {} });
		expect(await serialized()).toEqual([]);
	});
});
