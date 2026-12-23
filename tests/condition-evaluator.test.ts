import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	evaluateConditions,
	ConditionActionOption,
	ConditionMatchOn,
	TargetOption,
	TermOperator,
	type ConditionEvaluationResult
} from '#lib/index';
import { ConditionManager } from '#lib/lib/ConditionManager';
import {
	allFields,
	conditionManager,
	mainDefinition,
	opts,
	view
} from '#lib/Utils/store';
import type {
	BuilderOptions,
	Condition,
	ConditionAction,
	ConditionTerm,
	Field,
	FormDefinition
} from '#lib/Utils/types';

let conditionId = 0;
let actionId = 0;
let termId = 0;

function makeField(
	id: string,
	componentName: Field['componentName'] = 'Text',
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

function oneTab(fields: Field[]): FormDefinition[] {
	return [
		{
			tab: { id: 'main', label: 'Main', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
}

interface DefinitionFixture {
	formDefinition: FormDefinition[];
	conditions: Condition[];
}

function makeDefinition(fields: Field[], conditions: Condition[] = []): DefinitionFixture {
	return { formDefinition: oneTab(fields), conditions };
}

function makeTerm(
	fieldName: string,
	termOperator: TermOperator,
	value?: unknown,
	extra: Partial<ConditionTerm> = {}
): ConditionTerm {
	return {
		id: `term-${++termId}`,
		fieldName,
		termOperator,
		...(value !== undefined ? { value: value as string } : {}),
		...extra
	};
}

function makeAction(
	action: ConditionActionOption,
	objectNames: string[] = ['target'],
	extra: Partial<ConditionAction> = {}
): ConditionAction {
	return {
		id: `action-${++actionId}`,
		action,
		objectNames,
		...extra
	};
}

function makeCondition(partial: Partial<Condition> = {}): Condition {
	return {
		id: `condition-${++conditionId}`,
		priority: 1,
		matchOn: ConditionMatchOn.All,
		terms: [],
		actions: [],
		...partial
	};
}

function operationEvaluation(
	operator: TermOperator,
	currentValue: unknown,
	targetValue: unknown,
	extra: Partial<ConditionTerm> = {}
): boolean {
	const source = makeField('source', 'Text', currentValue);
	const target = makeField('target', 'Text', 'stay');
	const condition = makeCondition({
		terms: [makeTerm('source', operator, targetValue, extra)],
		actions: [makeAction(ConditionActionOption.Hide)]
	});
	const result = evaluateConditions(makeDefinition([source, target], [condition]), {
		source: currentValue,
		target: 'stay'
	});
	expect(result.valid).toBe(true);
	return result.fields.target.visible === false;
}

const operatorCases: Array<{
	name: string;
	operator: TermOperator;
	current: unknown;
	target: unknown;
	expected: boolean;
}> = [
	{ name: 'Equals string', operator: TermOperator.Equals, current: 'hello', target: 'hello', expected: true },
	{ name: 'Equals number coercion', operator: TermOperator.Equals, current: 5, target: '5', expected: true },
	{ name: 'Equals array contains', operator: TermOperator.Equals, current: ['a', 'b'], target: 'b', expected: true },
	{ name: 'NotEquals', operator: TermOperator.NotEquals, current: 'hello', target: 'world', expected: true },
	{ name: 'StartsWith', operator: TermOperator.StartsWith, current: 'hello world', target: 'hello', expected: true },
	{ name: 'NotStartsWith', operator: TermOperator.NotStartsWith, current: 'hello world', target: 'world', expected: true },
	{ name: 'EndsWith', operator: TermOperator.EndsWith, current: 'hello world', target: 'world', expected: true },
	{ name: 'NotEndsWith', operator: TermOperator.NotEndsWith, current: 'hello world', target: 'hello', expected: true },
	{ name: 'Contains text', operator: TermOperator.Contains, current: 'hello world', target: 'lo wo', expected: true },
	{ name: 'Contains array', operator: TermOperator.Contains, current: ['alpha', 'beta'], target: 'beta', expected: true },
	{ name: 'DoesNotContain', operator: TermOperator.DoesNotContain, current: 'hello', target: 'zzz', expected: true },
	{ name: 'GreaterThan', operator: TermOperator.GreaterThan, current: 10, target: 5, expected: true },
	{ name: 'LessThan', operator: TermOperator.LessThan, current: 5, target: 10, expected: true },
	{ name: 'Before', operator: TermOperator.Before, current: '2024-03-15', target: '2024-06-01', expected: true },
	{ name: 'After', operator: TermOperator.After, current: '2024-06-01', target: '2024-03-15', expected: true },
	{ name: 'IsFilled text', operator: TermOperator.IsFilled, current: 'text', target: undefined, expected: true },
	{ name: 'IsFilled zero', operator: TermOperator.IsFilled, current: 0, target: undefined, expected: true },
	{ name: 'IsEmpty empty string', operator: TermOperator.IsEmpty, current: '', target: undefined, expected: true },
	{ name: 'IsEmpty false', operator: TermOperator.IsEmpty, current: false, target: undefined, expected: true },
	{ name: 'IsEmpty empty array', operator: TermOperator.IsEmpty, current: [], target: undefined, expected: true }
];

const allOperators = Object.values(TermOperator).filter(
	(value): value is TermOperator => typeof value === 'number'
);

async function browserState(definition: DefinitionFixture, answers: Record<string, unknown>) {
	const fields = definition.formDefinition.flatMap((tab) =>
		tab.rows.flatMap((row) =>
			row.fields.map((field) => {
				const cloned = structuredClone(field) as Field;
				const name = cloned.htmlAttributes.name as string;
				if (Object.prototype.hasOwnProperty.call(answers, name)) {
					cloned.htmlAttributes.value = answers[name] as never;
				}
				return cloned;
			})
		)
	);
	const conditions = structuredClone(definition.conditions);

	allFields.set(fields);
	mainDefinition.set(definition.formDefinition);
	view.set('preview');
	opts.set({
		activeTabOrderValue: 1,
		formDefinition: definition.formDefinition,
		conditions,
		styling: {},
		componentOptions: []
	} as BuilderOptions);

	const manager = new ConditionManager();
	conditionManager.set(manager);
	await manager.initFields();
	return fields;
}

function comparableBrowserState(fields: Field[]) {
	const fieldState: ConditionEvaluationResult['fields'] = {};
	const values: ConditionEvaluationResult['values'] = {};
	for (const field of fields) {
		const name = field.htmlAttributes.name as string;
		fieldState[name] = {
			visible: field.hidden !== true,
			required: field.htmlAttributes.required === true,
			disabled: field.htmlAttributes.disabled === true
		};
		values[name] = field.htmlAttributes.value;
	}
	return { fields: fieldState, values };
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	allFields.set([]);
	conditionManager.set({ conditions: [] } as never);
	mainDefinition.set([]);
	opts.set({ styling: {}, componentOptions: [], formDefinition: [] } as BuilderOptions);
	view.set('preview');
});

describe('evaluateConditions term rules', () => {
	it('supports every term operator', () => {
		const covered = new Set(operatorCases.map((item) => item.operator));
		for (const operator of allOperators) {
			expect(covered.has(operator)).toBe(true);
		}

		for (const testCase of operatorCases) {
			expect(
				operationEvaluation(testCase.operator, testCase.current, testCase.target),
				testCase.name
			).toBe(testCase.expected);
		}
	});

	it('handles false cases and empty values for operators', () => {
		expect(operationEvaluation(TermOperator.Equals, 'hello', 'world')).toBe(false);
		expect(operationEvaluation(TermOperator.NotEquals, 'hello', 'hello')).toBe(false);
		expect(operationEvaluation(TermOperator.StartsWith, 'hello', 'world')).toBe(false);
		expect(operationEvaluation(TermOperator.StartsWith, '', 'x')).toBe(false);
		expect(operationEvaluation(TermOperator.StartsWith, 'hello', '')).toBe(false);
		expect(operationEvaluation(TermOperator.NotStartsWith, 'hello', 'hello')).toBe(false);
		expect(operationEvaluation(TermOperator.EndsWith, 'hello', 'hello world')).toBe(false);
		expect(operationEvaluation(TermOperator.NotEndsWith, 'hello world', 'world')).toBe(false);
		expect(operationEvaluation(TermOperator.Contains, 'hello world', '')).toBe(false);
		expect(operationEvaluation(TermOperator.DoesNotContain, 'hello', 'ell')).toBe(false);
		expect(operationEvaluation(TermOperator.GreaterThan, 'abc', 1)).toBe(false);
		expect(operationEvaluation(TermOperator.GreaterThan, '', 1)).toBe(false);
		expect(operationEvaluation(TermOperator.LessThan, 10, 5)).toBe(false);
		expect(operationEvaluation(TermOperator.Before, 'not-a-date', '2024-01-01')).toBe(false);
		expect(operationEvaluation(TermOperator.After, '2024-03-15', '2024-03-15')).toBe(false);

		for (const emptyValue of [undefined, null, '', false, []]) {
			expect(operationEvaluation(TermOperator.IsEmpty, emptyValue, undefined)).toBe(true);
			expect(operationEvaluation(TermOperator.IsFilled, emptyValue, undefined)).toBe(false);
		}
		for (const filledValue of ['text', 0, true, ['selected']]) {
			expect(operationEvaluation(TermOperator.IsEmpty, filledValue, undefined)).toBe(false);
			expect(operationEvaluation(TermOperator.IsFilled, filledValue, undefined)).toBe(true);
		}
	});

	it('reads the comparison value from another field when valueType is OtherField', () => {
		const source = makeField('source', 'Text', 'match');
		const other = makeField('other', 'Text', 'match');
		const target = makeField('target', 'Text', 'stay');
		const condition = makeCondition({
			terms: [
				makeTerm('source', TermOperator.Equals, undefined, {
					valueType: TargetOption.OtherField,
					targetFieldName: 'other'
				})
			],
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const definition = makeDefinition([source, other, target], [condition]);

		expect(
			evaluateConditions(definition, { source: 'match', other: 'match' }).fields.target.visible
		).toBe(false);
		expect(
			evaluateConditions(definition, { source: 'match', other: 'different' }).fields.target.visible
		).toBe(true);

		const broken = makeDefinition([source, target], [
			makeCondition({
				terms: [
					makeTerm('source', TermOperator.Equals, undefined, {
						valueType: TargetOption.OtherField,
						targetFieldName: 'missing'
					})
				],
				actions: [makeAction(ConditionActionOption.Hide)]
			})
		]);
		const brokenResult = evaluateConditions(broken, { source: 'match' });
		expect(brokenResult.valid).toBe(false);
		expect(brokenResult.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: 'unknown-target-field' })
			])
		);
	});
});

describe('evaluateConditions matching and actions', () => {
	it('supports ALL and ANY match modes and empty term lists', () => {
		const a = makeField('a', 'Text', 'foo');
		const b = makeField('b', 'Text', 'bar');
		const target = makeField('target', 'Text', 'stay');
		const terms = [
			makeTerm('a', TermOperator.Equals, 'foo'),
			makeTerm('b', TermOperator.Equals, 'baz')
		];

		const allCondition = makeCondition({
			terms,
			matchOn: ConditionMatchOn.All,
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const anyCondition = makeCondition({
			terms,
			matchOn: ConditionMatchOn.Any,
			actions: [makeAction(ConditionActionOption.Hide)]
		});

		expect(
			evaluateConditions(makeDefinition([a, b, target], [allCondition]), { a: 'foo', b: 'bar' })
				.fields.target.visible
		).toBe(true);
		expect(
			evaluateConditions(makeDefinition([a, b, target], [anyCondition]), { a: 'foo', b: 'bar' })
				.fields.target.visible
		).toBe(false);

		const emptyAll = makeCondition({
			matchOn: ConditionMatchOn.All,
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const emptyAny = makeCondition({
			matchOn: ConditionMatchOn.Any,
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		expect(
			evaluateConditions(makeDefinition([target], [emptyAll]), { target: 'stay' }).fields.target
				.visible
		).toBe(false);
		expect(
			evaluateConditions(makeDefinition([target], [emptyAny]), { target: 'stay' }).fields.target
				.visible
		).toBe(true);
	});

	it('skips disabled conditions', () => {
		const source = makeField('source', 'Text', 'yes');
		const target = makeField('target', 'Text', 'keep');
		const condition = makeCondition({
			disabled: true,
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const result = evaluateConditions(makeDefinition([source, target], [condition]), {
			source: 'yes',
			target: 'keep'
		});
		expect(result.valid).toBe(true);
		expect(result.fields.target).toEqual({ visible: true, required: false, disabled: false });
		expect(result.values.target).toBe('keep');
	});

	it('applies Hide and Show with value clearing and value restoration rules', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const hide = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const definition = makeDefinition([source, target], [hide]);

		const active = evaluateConditions(definition, { source: 'go', target: 'keep' });
		expect(active.valid).toBe(true);
		expect(active.fields.target).toEqual({ visible: false, required: false, disabled: true });
		expect(active.values.target).toBeNull();

		const inactive = evaluateConditions(definition, { source: 'stop', target: 'keep' });
		expect(inactive.fields.target).toEqual({ visible: true, required: false, disabled: false });
		expect(inactive.values.target).toBe('keep');

		const showTarget = makeField('target', 'Text', 'keep', {
			hidden: true,
			htmlAttributes: { disabled: true }
		});
		const show = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Show)]
		});
		const showDefinition = makeDefinition([source, showTarget], [show]);
		const shown = evaluateConditions(showDefinition, { source: 'go', target: 'keep' });
		expect(shown.fields.target).toEqual({ visible: true, required: false, disabled: false });
		expect(shown.values.target).toBe('keep');

		const hiddenAgain = evaluateConditions(showDefinition, { source: 'stop', target: 'keep' });
		expect(hiddenAgain.fields.target).toEqual({
			visible: false,
			required: false,
			disabled: true
		});
		expect(hiddenAgain.values.target).toBeNull();
	});

	it('applies Require, UnRequire, Enable, and Disable', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const cases: Array<{
			action: ConditionActionOption;
			expected: { visible: boolean; required: boolean; disabled: boolean };
		}> = [
			{
				action: ConditionActionOption.Require,
				expected: { visible: true, required: true, disabled: false }
			},
			{
				action: ConditionActionOption.UnRequire,
				expected: { visible: true, required: false, disabled: false }
			},
			{
				action: ConditionActionOption.Disable,
				expected: { visible: true, required: false, disabled: true }
			},
			{
				action: ConditionActionOption.Enable,
				expected: { visible: true, required: false, disabled: false }
			}
		];

		for (const testCase of cases) {
			const condition = makeCondition({
				terms: [makeTerm('source', TermOperator.Equals, 'go')],
				actions: [makeAction(testCase.action)]
			});
			const result = evaluateConditions(makeDefinition([source, target], [condition]), {
				source: 'go',
				target: 'keep'
			});
			expect(result.fields.target, String(testCase.action)).toEqual(testCase.expected);
			expect(result.values.target, String(testCase.action)).toBe('keep');
		}

		const staticRequired = makeField('target', 'Text', 'keep', {
			htmlAttributes: { required: true }
		});
		const unrequire = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.UnRequire)]
		});
		const unrequiredDefinition = makeDefinition([source, staticRequired], [unrequire]);
		expect(
			evaluateConditions(unrequiredDefinition, { source: 'go', target: 'keep' }).fields.target
				.required
		).toBe(false);
		expect(
			evaluateConditions(unrequiredDefinition, { source: 'stop', target: 'keep' }).fields.target
				.required
		).toBe(true);

		const require = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Require)]
		});
		const requireDefinition = makeDefinition([source, staticRequired], [require]);
		expect(
			evaluateConditions(requireDefinition, { source: 'stop', target: 'keep' }).fields.target
				.required
		).toBe(false);
	});

	it('returns ShowMessage output', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const message = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [
				makeAction(ConditionActionOption.ShowMessage, ['message-1'], {
					message: { text: 'Watch out', type: 'warning', duration: 500 }
				}),
				makeAction(ConditionActionOption.ShowMessage, ['message-2'], {
					message: { text: 'Default' }
				}),
				makeAction(ConditionActionOption.ShowMessage, ['message-3'], {
					message: { text: '' }
				})
			]
		});
		const definition = makeDefinition([source, target], [message]);

		expect(
			evaluateConditions(definition, { source: 'go', target: 'keep' }).messages
		).toEqual([
			{ text: 'Watch out', type: 'warning', duration: 500 },
			{ text: 'Default', type: 'info' }
		]);
		expect(
			evaluateConditions(definition, { source: 'stop', target: 'keep' }).messages
		).toEqual([]);
	});

	it('applies priority conflicts, shared actions, cascading, and undo', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const high = makeCondition({
			priority: 1,
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const low = makeCondition({
			priority: 2,
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Show)]
		});
		const priorityResult = evaluateConditions(makeDefinition([source, target], [high, low]), {
			source: 'go',
			target: 'keep'
		});
		expect(priorityResult.fields.target.visible).toBe(false);
		expect(priorityResult.values.target).toBeNull();

		const a = makeField('a', 'Text', 'yes');
		const b = makeField('b', 'Text', 'yes');
		const shared = makeField('target', 'Text', 'keep', { hidden: true });
		const first = makeCondition({
			terms: [makeTerm('a', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		const second = makeCondition({
			terms: [makeTerm('b', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		const sharedDefinition = makeDefinition([a, b, shared], [first, second]);
		expect(
			evaluateConditions(sharedDefinition, { a: 'no', b: 'yes', target: 'keep' }).fields.target
				.visible
		).toBe(true);
		const bothFalse = evaluateConditions(sharedDefinition, {
			a: 'no',
			b: 'no',
			target: 'keep'
		});
		expect(bothFalse.fields.target.visible).toBe(false);
		expect(bothFalse.values.target).toBeNull();

		const trigger = makeField('trigger', 'Text', 'go');
		const middle = makeField('middle', 'Text', 'keep');
		const finalField = makeField('final', 'Text', 'last');
		const hideMiddle = makeCondition({
			terms: [makeTerm('trigger', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Hide, ['middle'])]
		});
		const hideFinal = makeCondition({
			terms: [makeTerm('middle', TermOperator.IsEmpty)],
			actions: [makeAction(ConditionActionOption.Hide, ['final'])]
		});
		const cascadeDefinition = makeDefinition([trigger, middle, finalField], [
			hideMiddle,
			hideFinal
		]);
		const cascade = evaluateConditions(cascadeDefinition, {
			trigger: 'go',
			middle: 'keep',
			final: 'last'
		});
		expect(cascade.fields.middle.visible).toBe(false);
		expect(cascade.values.middle).toBeNull();
		expect(cascade.fields.final.visible).toBe(false);
		expect(cascade.values.final).toBeNull();

		const undone = evaluateConditions(cascadeDefinition, {
			trigger: 'stop',
			middle: 'keep',
			final: 'last'
		});
		expect(undone.fields.final.visible).toBe(true);
		expect(undone.values.middle).toBe('keep');
	});
});

describe('evaluateConditions errors, purity, and parity', () => {
	it('reports unsupported actions, disabled actions, and allowed-list errors', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const unsupported = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [
				makeAction(ConditionActionOption.Clear, ['target']),
				makeAction(ConditionActionOption.Webhook, ['target'], {
					url: 'https://example.com/hook'
				})
			]
		});
		const unsupportedResult = evaluateConditions(
			makeDefinition([source, target], [unsupported]),
			{ source: 'go', target: 'keep' }
		);
		expect(unsupportedResult.valid).toBe(false);
		expect(unsupportedResult.errors).toEqual([
			expect.objectContaining({
				conditionId: unsupported.id,
				code: 'unsupported-condition-action',
				message: expect.stringContaining('Clear')
			}),
			expect.objectContaining({
				conditionId: unsupported.id,
				code: 'unsupported-condition-action',
				message: expect.stringContaining('Send Webhook')
			})
		]);

		const disabledResult = evaluateConditions(
			makeDefinition([source, target], [
				makeCondition({
					terms: [makeTerm('source', TermOperator.Equals, 'go')],
					actions: [makeAction(ConditionActionOption.Hide)]
				})
			]),
			{ source: 'go', target: 'keep' },
			{ disabledConditionActions: ['Hide'] }
		);
		expect(disabledResult.valid).toBe(false);
		expect(disabledResult.errors[0]).toMatchObject({
			code: 'disabled-condition-action',
			message: 'Action "Hide" is disabled'
		});

		const allowedResult = evaluateConditions(
			makeDefinition([source, target], [
				makeCondition({
					terms: [makeTerm('source', TermOperator.Equals, 'go')],
					actions: [makeAction(ConditionActionOption.Hide)]
				})
			]),
			{ source: 'go', target: 'keep' },
			{ allowedConditionActions: [ConditionActionOption.Show] }
		);
		expect(allowedResult.valid).toBe(false);
		expect(allowedResult.errors[0]).toMatchObject({
			code: 'disallowed-condition-action',
			message: 'Action "Hide" is not allowed'
		});
	});

	it('accepts enum values and names for disabled and allowed action options', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const definition = makeDefinition([source, target], [
			makeCondition({
				terms: [makeTerm('source', TermOperator.Equals, 'go')],
				actions: [makeAction(ConditionActionOption.Hide)]
			})
		]);

		const disabledByEnum = evaluateConditions(definition, { source: 'go', target: 'keep' }, {
			disabledConditionActions: [ConditionActionOption.Hide]
		});
		expect(disabledByEnum.errors[0]).toMatchObject({
			code: 'disabled-condition-action',
			message: 'Action "Hide" is disabled'
		});
		expect(disabledByEnum.fields.target.visible).toBe(true);

		const allowedByName = evaluateConditions(definition, { source: 'go', target: 'keep' }, {
			allowedConditionActions: ['Show']
		});
		expect(allowedByName.valid).toBe(false);
		expect(allowedByName.errors[0]).toMatchObject({ code: 'disallowed-condition-action' });

		const allowedResult = evaluateConditions(definition, { source: 'go', target: 'keep' }, {
			allowedConditionActions: ['Hide', ConditionActionOption.None]
		});
		expect(allowedResult.valid).toBe(true);
		expect(allowedResult.fields.target).toEqual({
			visible: false,
			required: false,
			disabled: true
		});
	});

	it('reports malformed definitions and condition containers', () => {
		expect(evaluateConditions(null as never)).toMatchObject({
			valid: false,
			fields: {},
			values: {},
			errors: [expect.objectContaining({ code: 'invalid-form-definition' })]
		});
		expect(evaluateConditions('not json')).toMatchObject({
			valid: false,
			errors: [expect.objectContaining({ code: 'invalid-json' })]
		});
		expect(evaluateConditions({ formDefinition: 'nope' } as never)).toMatchObject({
			valid: false,
			errors: [expect.objectContaining({ code: 'invalid-form-definition' })]
		});
		expect(
			evaluateConditions({ formDefinition: [], conditions: 'nope' } as never)
		).toMatchObject({
			valid: false,
			errors: [expect.objectContaining({ code: 'invalid-conditions' })]
		});

		const result = evaluateConditions({
			formDefinition: oneTab([makeField('source', 'Text', 'go')]),
			conditions: [
				null,
				{ id: 'c-bad-shapes', matchOn: ConditionMatchOn.All, terms: 'nope', actions: 'nope' },
				{
					id: 'c-bad-items',
					matchOn: ConditionMatchOn.All,
					terms: [null, { id: 't1', fieldName: 'source', termOperator: TermOperator.IsFilled }],
					actions: [null, { id: 'a1', action: ConditionActionOption.None }]
				}
			]
		} as never);
		expect(result.valid).toBe(false);
		expect(result.errors.map((error) => error.code)).toEqual(
			expect.arrayContaining([
				'invalid-condition',
				'invalid-condition-terms',
				'invalid-condition-actions',
				'invalid-term',
				'invalid-action'
			])
		);
	});

	it('reports broken references and invalid term/action shapes by default', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const condition = makeCondition({
			matchOn: 9 as ConditionMatchOn,
			terms: [
				makeTerm('missing', TermOperator.Equals, 'x'),
				makeTerm('source', 99 as TermOperator, 'x')
			],
			actions: [
				makeAction(ConditionActionOption.Hide, []),
				makeAction(ConditionActionOption.Show, ['missing-target']),
				makeAction(999 as ConditionActionOption, ['target'])
			]
		});
		const result = evaluateConditions(makeDefinition([source, target], [condition]), {
			source: 'go',
			target: 'keep'
		});
		expect(result.valid).toBe(false);
		const codes = result.errors.map((error) => error.code);
		expect(codes).toEqual(
			expect.arrayContaining([
				'invalid-condition-match-on',
				'unknown-field',
				'invalid-term-operator',
				'missing-action-target',
				'unknown-action-target',
				'invalid-condition-action'
			])
		);
		for (const error of result.errors) {
			expect(error.conditionId).toBe(condition.id);
			expect(error.message.length).toBeGreaterThan(0);
		}

		const nonStrict = evaluateConditions(
			makeDefinition([source, target], [condition]),
			{ source: 'go', target: 'keep' },
			{ strict: false }
		);
		expect(nonStrict.valid).toBe(false);
		expect(nonStrict.errors.map((error) => error.code)).toEqual(['invalid-condition-action']);
	});

	it('accepts JSON strings and FormDefinition lists, and returns every input field', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const header = makeField('header', 'Header', 'heading');
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Disable)]
		});
		const definition = makeDefinition([source, target, header], [condition]);
		const fromJson = evaluateConditions(JSON.stringify(definition), {
			source: 'go',
			target: 'keep'
		});
		const fromList = evaluateConditions(definition.formDefinition, {
			source: 'go',
			target: 'keep'
		}, { conditions: definition.conditions });
		const fromObject = evaluateConditions(definition, { source: 'go', target: 'keep' });

		expect(fromJson).toEqual(fromObject);
		expect(fromList).toEqual(fromObject);
		expect(Object.keys(fromObject.fields).sort()).toEqual(['source', 'target']);
		expect(Object.keys(fromObject.values).sort()).toEqual(['source', 'target']);
		expect(fromObject.fields.target.disabled).toBe(true);
	});

	it('does not mutate the input definition or answers', () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep');
		const definition = makeDefinition([source, target], [
			makeCondition({
				terms: [makeTerm('source', TermOperator.Equals, 'go')],
				actions: [
					makeAction(ConditionActionOption.Hide),
					makeAction(ConditionActionOption.ShowMessage, ['message-1'], {
						message: { text: 'Note' }
					})
				]
			})
		]);
		const answers = { source: 'go', target: ['keep'] };
		const definitionSnapshot = JSON.stringify(definition);
		const answersSnapshot = JSON.stringify(answers);

		const result = evaluateConditions(definition, answers);

		expect(JSON.stringify(definition)).toBe(definitionSnapshot);
		expect(JSON.stringify(answers)).toBe(answersSnapshot);
		expect(result.values.target).toBeNull();
		expect(answers.target).toEqual(['keep']);
	});

	it('matches the browser ConditionManager on the same definitions', async () => {
		const scenarios: Array<{
			name: string;
			definition: DefinitionFixture;
			answers: Record<string, unknown>;
		}> = [
			{
				name: 'Hide with priority conflict',
				definition: makeDefinition(
					[
						makeField('source', 'Text', ''),
						makeField('target', 'Text', 'keep', {
							htmlAttributes: { required: false, disabled: false }
						})
					],
					[
						makeCondition({
							priority: 1,
							terms: [makeTerm('source', TermOperator.Equals, 'go')],
							actions: [makeAction(ConditionActionOption.Hide)]
						}),
						makeCondition({
							priority: 2,
							terms: [makeTerm('source', TermOperator.Equals, 'go')],
							actions: [makeAction(ConditionActionOption.Show)]
						})
					]
				),
				answers: { source: 'go', target: 'keep' }
			},
			{
				name: 'Require, Disable, and undo when condition is false',
				definition: makeDefinition(
					[
						makeField('source', 'Text', ''),
						makeField('target', 'Text', 'keep', {
							htmlAttributes: { required: true, disabled: false }
						})
					],
					[
						makeCondition({
							terms: [makeTerm('source', TermOperator.Equals, 'go')],
							actions: [
								makeAction(ConditionActionOption.Require),
								makeAction(ConditionActionOption.Disable)
							]
						})
					]
				),
				answers: { source: 'go', target: 'keep' }
			},
			{
				name: 'Cascading Hide through cleared value',
				definition: makeDefinition(
					[
						makeField('trigger', 'Text', ''),
						makeField('middle', 'Text', 'keep'),
						makeField('final', 'Text', 'last')
					],
					[
						makeCondition({
							terms: [makeTerm('trigger', TermOperator.Equals, 'go')],
							actions: [makeAction(ConditionActionOption.Hide, ['middle'])]
						}),
						makeCondition({
							terms: [makeTerm('middle', TermOperator.IsEmpty)],
							actions: [makeAction(ConditionActionOption.Hide, ['final'])]
						})
					]
				),
				answers: { trigger: 'go', middle: 'keep', final: 'last' }
			},
			{
				name: 'Inactive condition undo',
				definition: makeDefinition(
					[
						makeField('source', 'Text', ''),
						makeField('target', 'Text', 'keep', {
							hidden: true,
							htmlAttributes: { required: true, disabled: true }
						})
					],
					[
						makeCondition({
							terms: [makeTerm('source', TermOperator.Equals, 'go')],
							actions: [
								makeAction(ConditionActionOption.Show),
								makeAction(ConditionActionOption.UnRequire),
								makeAction(ConditionActionOption.Enable)
							]
						})
					]
				),
				answers: { source: 'stop', target: 'keep' }
			}
		];

		for (const scenario of scenarios) {
			const evaluatorResult = evaluateConditions(scenario.definition, scenario.answers);
			expect(evaluatorResult.valid, scenario.name).toBe(true);

			const browserFields = await browserState(scenario.definition, scenario.answers);
			const browser = comparableBrowserState(browserFields);
			expect(evaluatorResult.fields, scenario.name).toEqual(browser.fields);
			expect(evaluatorResult.values, scenario.name).toEqual(browser.values);
		}
	});
});
