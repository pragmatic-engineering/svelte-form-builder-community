import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ConditionActionOption,
	ConditionMatchOn,
	TargetOption,
	TermOperator,
	conditionActionFromName,
	conditionActionNames,
	conditionActionToName,
	conditionMatchOnFromName,
	conditionMatchOnNames,
	conditionMatchOnToName,
	targetOptionFromName,
	targetOptionNames,
	targetOptionToName,
	termOperatorFromName,
	termOperatorNames,
	termOperatorToName,
	validateDefinition,
	type ConditionActionName,
	type ConditionMatchOnName,
	type TargetOptionName,
	type TermOperatorName
} from '#lib/index';
import { ActionFactory } from '#lib/Conditions/Actions/ActionFactory';
import {
	getAvailableConditionActions,
	getDefaultConditionAction,
	isConditionActionDisabled
} from '#lib/Conditions/UI/ConditionUITypes';
import { opts } from '#lib/Utils/store';
import type {
	BuilderOptions,
	Condition,
	Field,
	FormDefinition
} from '#lib/Utils/types';

const expectedConditionActions: Record<string, number> = {
	None: 0,
	Show: 1,
	Hide: 2,
	Require: 3,
	UnRequire: 4,
	Enable: 5,
	Disable: 6,
	ShowTab: 7,
	HideTab: 8,
	ActivateTab: 9,
	SkipToField: 10,
	ShowMessage: 11,
	Clear: 12,
	Copy: 13,
	Calculation: 14,
	CustomFunction: 15,
	Redirect: 16,
	FocusField: 17,
	Webhook: 18,
	ShowResult: 19
};

const expectedTermOperators: Record<string, number> = {
	Equals: 0,
	NotEquals: 1,
	StartsWith: 2,
	NotStartsWith: 3,
	EndsWith: 4,
	NotEndsWith: 5,
	GreaterThan: 6,
	LessThan: 7,
	Before: 8,
	After: 9,
	IsFilled: 10,
	IsEmpty: 11,
	DoesNotContain: 12,
	Contains: 13
};

type NumericEnum = Record<string, string | number>;

function numericMembers<T extends number>(enumObject: NumericEnum): Array<[T, string]> {
	return Object.entries(enumObject)
		.filter((entry): entry is [string, number] => typeof entry[1] === 'number')
		.map(([name, value]) => [value as T, name]);
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	opts.set({ styling: {}, componentOptions: [], formDefinition: [] } as BuilderOptions);
});

describe('condition enum root exports', () => {
	it('keeps every numeric value unchanged', () => {
		for (const [name, value] of Object.entries(expectedConditionActions)) {
			expect(ConditionActionOption[name as keyof typeof ConditionActionOption]).toBe(value);
		}
		for (const [name, value] of Object.entries(expectedTermOperators)) {
			expect(TermOperator[name as keyof typeof TermOperator]).toBe(value);
		}
		expect(ConditionMatchOn.Any).toBe(0);
		expect(ConditionMatchOn.All).toBe(1);
		expect(TargetOption.Value).toBe(0);
		expect(TargetOption.PreDefinedValue).toBe(1);
		expect(TargetOption.OtherField).toBe(2);
	});

	it('has stable canonical string names for every enum member', () => {
		expect(conditionActionToName(ConditionActionOption.Webhook)).toBe('Webhook');
		expect(conditionActionToName(ConditionActionOption.UnRequire)).toBe('UnRequire');
		expect(conditionActionToName(ConditionActionOption.ShowMessage)).toBe('ShowMessage');
		expect(conditionActionToName(ConditionActionOption.ShowResult)).toBe('ShowResult');
		expect(termOperatorToName(TermOperator.DoesNotContain)).toBe('DoesNotContain');
		expect(termOperatorToName(TermOperator.NotEquals)).toBe('NotEquals');
		expect(targetOptionToName(TargetOption.PreDefinedValue)).toBe('PreDefinedValue');
		expect(conditionMatchOnToName(ConditionMatchOn.All)).toBe('All');

		for (const [value, name] of numericMembers<ConditionActionOption>(ConditionActionOption)) {
			expect(conditionActionNames[value]).toBe(name);
			expect(conditionActionToName(value)).toBe(name);
		}
		for (const [value, name] of numericMembers<TermOperator>(TermOperator)) {
			expect(termOperatorNames[value]).toBe(name);
			expect(termOperatorToName(value)).toBe(name);
		}
		for (const [value, name] of numericMembers<ConditionMatchOn>(ConditionMatchOn)) {
			expect(conditionMatchOnNames[value]).toBe(name);
			expect(conditionMatchOnToName(value)).toBe(name);
		}
		for (const [value, name] of numericMembers<TargetOption>(TargetOption)) {
			expect(targetOptionNames[value]).toBe(name);
			expect(targetOptionToName(value)).toBe(name);
		}
	});

	it('parses every canonical name back to the original numeric value', () => {
		for (const [value, name] of numericMembers<ConditionActionOption>(ConditionActionOption)) {
			expect(conditionActionFromName(name)).toBe(value);
		}
		for (const [value, name] of numericMembers<TermOperator>(TermOperator)) {
			expect(termOperatorFromName(name)).toBe(value);
		}
		for (const [value, name] of numericMembers<ConditionMatchOn>(ConditionMatchOn)) {
			expect(conditionMatchOnFromName(name)).toBe(value);
		}
		for (const [value, name] of numericMembers<TargetOption>(TargetOption)) {
			expect(targetOptionFromName(name)).toBe(value);
		}
	});

	it('returns undefined for unknown names', () => {
		expect(conditionActionFromName('not-an-action')).toBeUndefined();
		expect(conditionActionFromName('webhook')).toBeUndefined();
		expect(conditionActionFromName('18')).toBeUndefined();
		expect(conditionActionFromName('')).toBeUndefined();
		expect(conditionActionFromName('toString')).toBeUndefined();
		expect(conditionActionFromName('__proto__')).toBeUndefined();
		expect(conditionMatchOnFromName('Some')).toBeUndefined();
		expect(termOperatorFromName('NotEqual')).toBeUndefined();
		expect(targetOptionFromName('Other')).toBeUndefined();
	});

	it('freezes the name maps and exposes only enum value to canonical name entries', () => {
		for (const names of [
			conditionActionNames,
			conditionMatchOnNames,
			termOperatorNames,
			targetOptionNames
		]) {
			expect(Object.isFrozen(names)).toBe(true);
		}

		expect(Object.keys(conditionActionNames)).toHaveLength(
			numericMembers<ConditionActionOption>(ConditionActionOption).length
		);
		expect(Object.keys(termOperatorNames)).toHaveLength(
			numericMembers<TermOperator>(TermOperator).length
		);
		expect(conditionActionNames[999 as ConditionActionOption]).toBeUndefined();
	});

	it('exposes typed helper results and names from the root', () => {
		const actionName: ConditionActionName = conditionActionToName(ConditionActionOption.Show);
		const matchOnName: ConditionMatchOnName = conditionMatchOnToName(ConditionMatchOn.Any);
		const operatorName: TermOperatorName = termOperatorToName(TermOperator.Equals);
		const targetName: TargetOptionName = targetOptionToName(TargetOption.Value);

		expect(actionName).toBe('Show');
		expect(matchOnName).toBe('Any');
		expect(operatorName).toBe('Equals');
		expect(targetName).toBe('Value');
	});
});

describe('disabledConditionActions string names', () => {
	it('accepts enum values and names in helper functions', () => {
		const disabled: Array<ConditionActionOption | ConditionActionName> = [
			ConditionActionOption.Webhook,
			'Redirect',
			'ShowResult'
		];

		expect(isConditionActionDisabled(ConditionActionOption.Webhook, disabled)).toBe(true);
		expect(isConditionActionDisabled(ConditionActionOption.Redirect, disabled)).toBe(true);
		expect(isConditionActionDisabled(ConditionActionOption.ShowResult, disabled)).toBe(true);
		expect(isConditionActionDisabled(ConditionActionOption.Show, disabled)).toBe(false);
		expect(
			isConditionActionDisabled(
				ConditionActionOption.Show,
				['Unknown'] as unknown as ConditionActionName[]
			)
		).toBe(false);

		const available = getAvailableConditionActions(disabled).map((action) => action.value);
		expect(available).not.toContain(ConditionActionOption.Webhook);
		expect(available).not.toContain(ConditionActionOption.Redirect);
		expect(available).not.toContain(ConditionActionOption.ShowResult);
		expect(available).toContain(ConditionActionOption.Show);
		expect(getDefaultConditionAction(['Show', 'Hide'])).toBe(ConditionActionOption.Require);
	});

	it('blocks an action in ActionFactory when its string name is disabled', () => {
		opts.set({
			styling: {},
			componentOptions: [],
			formDefinition: [],
			disabledConditionActions: ['Webhook']
		} as BuilderOptions);
		const field = {
			componentName: 'Text',
			htmlAttributes: { id: 'target', name: 'target', value: '' },
			labelAttributes: { label: 'Target' },
			dataAttributes: []
		} as Field;
		const webhookAction = {
			id: 'action-1',
			action: ConditionActionOption.Webhook,
			objectNames: ['target'],
			url: 'https://example.com/hook'
		};
		const showAction = {
			id: 'action-2',
			action: ConditionActionOption.Show,
			objectNames: ['target']
		};

		expect(
			ActionFactory.GetAction({ field, objectName: 'target', action: webhookAction })
		).toBeUndefined();
		expect(
			ActionFactory.GetAction({ field, objectName: 'target', action: showAction })
		).toBeTruthy();
	});

	it('accepts string names in BuilderOptions and validateDefinition options', () => {
		const options: Partial<BuilderOptions> = {
			disabledConditionActions: [ConditionActionOption.Webhook, 'Redirect']
		};
		expect(options.disabledConditionActions).toEqual([ConditionActionOption.Webhook, 'Redirect']);

		const definition: FormDefinition[] = [
			{
				tab: { id: 'main', label: 'Main', tabOrder: 1 },
				rows: [
					{
						rowID: 1,
						fields: [
							{
								componentName: 'Text',
								htmlAttributes: { id: 'source', name: 'source', value: '' },
								labelAttributes: { label: 'Source' },
								dataAttributes: []
							}
						]
					}
				]
			}
		];
		const conditions: Condition[] = [
			{
				id: 'c1',
				priority: 1,
				matchOn: ConditionMatchOn.All,
				terms: [
					{
						id: 't1',
						fieldName: 'source',
						termOperator: TermOperator.IsFilled,
						valueType: TargetOption.Value
					}
				],
				actions: [
					{
						id: 'a1',
						action: ConditionActionOption.Webhook,
						objectNames: ['source'],
						url: 'https://example.com/hook'
					},
					{
						id: 'a2',
						action: ConditionActionOption.Redirect,
						objectNames: ['source'],
						url: 'https://example.com/out'
					}
				]
			}
		];

		const result = validateDefinition(
			{ formDefinition: definition, conditions },
			{ disabledConditionActions: [ConditionActionOption.Webhook, 'Redirect'] }
		);
		expect(result.valid).toBe(false);
		expect(result.errors).toEqual([
			{
				path: 'conditions[0].actions[0].action',
				message: 'Action "Send Webhook" is disabled',
				code: 'disabled-condition-action'
			},
			{
				path: 'conditions[0].actions[1].action',
				message: 'Action "Redirect" is disabled',
				code: 'disabled-condition-action'
			}
		]);
	});
});
