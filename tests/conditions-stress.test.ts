import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { ConditionManager } from '#lib/lib/ConditionManager';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import {
	allFields,
	componentInstances,
	conditionManager,
	mainDefinition,
	opts,
	view
} from '#lib/Utils/store';
import {
	ConditionActionOption,
	ConditionMatchOn,
	TargetOption,
	TermOperator,
	type BuilderOptions,
	type Condition,
	type ConditionAction,
	type ConditionTerm,
	type Field,
	type FormComponentsType,
	type FormDefinition
} from '#lib/Utils/types';
import { DEFAULT_TOAST_DURATION, getToastRegistry, toast } from '#lib/toast';

let conditionId = 0;
let actionId = 0;
let termId = 0;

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

function makeTerm(
	fieldName: string,
	termOperator: TermOperator,
	value?: string | number | boolean,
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

async function boot(
	fields: Field[],
	conditions: Condition[],
	options: { tabs?: FormDefinition[]; opts?: Partial<BuilderOptions> } = {}
) {
	allFields.set(fields);
	const tabs = options.tabs ?? [
		{
			tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
			rows: fields.length ? [{ rowID: 1, fields }] : []
		}
	];
	mainDefinition.set(tabs);
	opts.set({
		activeTabOrderValue: 1,
		conditions,
		...(options.opts ?? {})
	} as BuilderOptions);
	const manager = new ConditionManager();
	conditionManager.set(manager);
	await manager.initFields();
	return manager;
}

async function setupAction(
	sourceInitial: string,
	actionConfig: ConditionAction,
	options: {
		targetValue?: unknown;
		targetComponentName?: FormComponentsType;
		targetExtra?: Partial<Field>;
		fields?: Field[];
		tabs?: FormDefinition[];
		opts?: Partial<BuilderOptions>;
		sourceTerm?: ConditionTerm;
	} = {}
) {
	const source = makeField('source', 'Text', sourceInitial);
	const target = makeField(
		'target',
		options.targetComponentName ?? 'Text',
		options.targetValue !== undefined ? options.targetValue : 'keep',
		options.targetExtra ?? {}
	);
	const fields = [source, target, ...(options.fields ?? [])];
	const condition = makeCondition({
		terms: [options.sourceTerm ?? makeTerm('source', TermOperator.Equals, 'yes')],
		actions: [actionConfig]
	});
	const tabs = options.tabs ?? [
		{
			tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
	const manager = await boot(fields, [condition], { tabs, opts: options.opts });
	return { manager, source, target, fields, condition: manager.conditions[0] };
}

async function setSourceValue(manager: ConditionManager, field: Field, value: unknown) {
	field.htmlAttributes.value = value as never;
	await manager.EvaluateFieldValue(undefined, field);
}

async function flushAsync() {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

function evaluateTerm(
	field: Field,
	term: ConditionTerm,
	options: { fields?: Field[]; override?: unknown; component?: unknown } = {}
) {
	allFields.set([field, ...(options.fields ?? [])]);
	opts.set({} as BuilderOptions);
	componentInstances.set(
		options.component ? ({ [field.htmlAttributes.id as string]: options.component } as never) : {}
	);
	const manager = new ConditionManager();
	const condition = makeCondition({ terms: [term] });
	return manager.TermsAreMet(condition, field, options.override);
}

function addTabElement(label: string, display = 'block') {
	const element = document.createElement('div');
	element.id = `svelte-fb-tab-${label}`;
	element.style.display = display;
	document.body.appendChild(element);
	return element;
}

beforeEach(() => {
	localStorage.clear();
	allFields.set([]);
	mainDefinition.set([]);
	conditionManager.set({} as never);
	componentInstances.set({});
	view.set('preview');
	opts.set({} as never);
	toast.dismiss();
	toast.configure({ enabled: true, duration: DEFAULT_TOAST_DURATION });
});

afterEach(() => {
	toast.dismiss();
	vi.useRealTimers();
	for (const element of document.querySelectorAll('[id^="svelte-fb-tab-"]')) {
		element.remove();
	}
});

describe('condition term operators', () => {
	it('evaluates Equals for strings, numbers, and arrays', () => {
		const field = makeField('source', 'Text', 'hello');
		expect(evaluateTerm(field, makeTerm('source', TermOperator.Equals, 'hello'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.Equals, 'world'))).toBe(false);

		const numeric = makeField('source', 'Number', 5);
		expect(evaluateTerm(numeric, makeTerm('source', TermOperator.Equals, '5'))).toBe(true);
		expect(evaluateTerm(numeric, makeTerm('source', TermOperator.Equals, 6))).toBe(false);

		const arrayField = makeField('source', 'Checkbox Group', ['a', 'b']);
		expect(evaluateTerm(arrayField, makeTerm('source', TermOperator.Equals, 'b'))).toBe(true);
		expect(evaluateTerm(arrayField, makeTerm('source', TermOperator.Equals, 'c'))).toBe(false);
	});

	it('evaluates NotEquals as the inverse of Equals', () => {
		const field = makeField('source', 'Text', 'hello');
		expect(evaluateTerm(field, makeTerm('source', TermOperator.NotEquals, 'world'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.NotEquals, 'hello'))).toBe(false);

		const arrayField = makeField('source', 'Checkbox Group', ['a']);
		expect(evaluateTerm(arrayField, makeTerm('source', TermOperator.NotEquals, 'b'))).toBe(true);
		expect(evaluateTerm(arrayField, makeTerm('source', TermOperator.NotEquals, 'a'))).toBe(false);
	});

	it('evaluates StartsWith and NotStartsWith, including empty and missing values', () => {
		const field = makeField('source', 'Text', 'hello world');
		expect(evaluateTerm(field, makeTerm('source', TermOperator.StartsWith, 'hello'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.StartsWith, 'world'))).toBe(false);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.StartsWith, ''))).toBe(false);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.NotStartsWith, 'world'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.NotStartsWith, 'hello'))).toBe(false);

		const empty = makeField('source', 'Text', '');
		expect(evaluateTerm(empty, makeTerm('source', TermOperator.StartsWith, 'x'))).toBe(false);
		expect(evaluateTerm(empty, makeTerm('source', TermOperator.StartsWith))).toBe(false);
	});

	it('evaluates EndsWith and NotEndsWith, including empty and missing values', () => {
		const field = makeField('source', 'Text', 'hello world');
		expect(evaluateTerm(field, makeTerm('source', TermOperator.EndsWith, 'world'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.EndsWith, 'hello'))).toBe(false);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.EndsWith, ''))).toBe(false);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.NotEndsWith, 'hello'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.NotEndsWith, 'world'))).toBe(false);
	});

	it('evaluates Contains and DoesNotContain for text and arrays', () => {
		const field = makeField('source', 'Text', 'hello world');
		expect(evaluateTerm(field, makeTerm('source', TermOperator.Contains, 'lo wo'))).toBe(true);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.Contains, 'missing'))).toBe(false);
		expect(evaluateTerm(field, makeTerm('client-placeholder', TermOperator.Contains, 'x'))).toBe(
			false
		);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.Contains, ''))).toBe(false);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.DoesNotContain, 'missing'))).toBe(
			true
		);
		expect(evaluateTerm(field, makeTerm('source', TermOperator.DoesNotContain, 'hello'))).toBe(
			false
		);

		const arrayField = makeField('source', 'Checkbox Group', ['alpha', 'beta']);
		expect(evaluateTerm(arrayField, makeTerm('source', TermOperator.Contains, 'beta'))).toBe(true);
		expect(evaluateTerm(arrayField, makeTerm('source', TermOperator.Contains, 'gamma'))).toBe(
			false
		);
		expect(
			evaluateTerm(arrayField, makeTerm('source', TermOperator.DoesNotContain, 'gamma'))
		).toBe(true);
	});

	it('evaluates GreaterThan and LessThan with valid, invalid, and missing values', () => {
		const ten = makeField('source', 'Number', 10);
		expect(evaluateTerm(ten, makeTerm('source', TermOperator.GreaterThan, 5))).toBe(true);
		expect(evaluateTerm(ten, makeTerm('source', TermOperator.GreaterThan, 10))).toBe(false);
		expect(evaluateTerm(ten, makeTerm('source', TermOperator.GreaterThan, 20))).toBe(false);
		expect(evaluateTerm(ten, makeTerm('source', TermOperator.LessThan, 20))).toBe(true);
		expect(evaluateTerm(ten, makeTerm('source', TermOperator.LessThan, 10))).toBe(false);
		expect(evaluateTerm(ten, makeTerm('source', TermOperator.LessThan, 5))).toBe(false);

		const zero = makeField('source', 'Number', 0);
		expect(evaluateTerm(zero, makeTerm('source', TermOperator.GreaterThan, -1))).toBe(true);
		expect(evaluateTerm(zero, makeTerm('source', TermOperator.LessThan, 1))).toBe(true);

		const invalid = makeField('source', 'Number', '');
		expect(evaluateTerm(invalid, makeTerm('source', TermOperator.GreaterThan, 1))).toBe(false);
		expect(evaluateTerm(invalid, makeTerm('source', TermOperator.LessThan, 1))).toBe(false);

		const nonNumeric = makeField('source', 'Text', 'abc');
		expect(evaluateTerm(nonNumeric, makeTerm('source', TermOperator.GreaterThan, 1))).toBe(false);
		expect(evaluateTerm(nonNumeric, makeTerm('source', TermOperator.LessThan, 1))).toBe(false);

		const missingTarget = makeField('source', 'Number', 5);
		expect(evaluateTerm(missingTarget, makeTerm('source', TermOperator.GreaterThan))).toBe(false);
		expect(evaluateTerm(missingTarget, makeTerm('source', TermOperator.LessThan))).toBe(false);
	});

	it('evaluates Before and After for dates and rejects invalid dates', () => {
		const date = makeField('source', 'Date', '2024-03-15');
		expect(evaluateTerm(date, makeTerm('source', TermOperator.Before, '2024-06-01'))).toBe(true);
		expect(evaluateTerm(date, makeTerm('source', TermOperator.Before, '2024-01-01'))).toBe(false);
		expect(evaluateTerm(date, makeTerm('source', TermOperator.Before, '2024-03-15'))).toBe(false);
		expect(evaluateTerm(date, makeTerm('source', TermOperator.After, '2024-01-01'))).toBe(true);
		expect(evaluateTerm(date, makeTerm('source', TermOperator.After, '2024-06-01'))).toBe(false);
		expect(evaluateTerm(date, makeTerm('source', TermOperator.After, '2024-03-15'))).toBe(false);

		const invalid = makeField('source', 'Date', 'not-a-date');
		expect(evaluateTerm(invalid, makeTerm('source', TermOperator.Before, '2024-01-01'))).toBe(
			false
		);
		expect(evaluateTerm(invalid, makeTerm('source', TermOperator.After, '2024-01-01'))).toBe(
			false
		);
		expect(evaluateTerm(date, makeTerm('source', TermOperator.Before, 'not-a-date'))).toBe(false);
		expect(evaluateTerm(makeField('source', 'Date', ''), makeTerm('source', TermOperator.Before, '2024-01-01'))).toBe(false);
	});

	it('evaluates IsEmpty and IsFilled for all empty shapes and custom components', () => {
		for (const value of ['', null, undefined, false, []]) {
			const field = makeField('source', 'Text', value);
			expect(evaluateTerm(field, makeTerm('source', TermOperator.IsEmpty))).toBe(true);
			expect(evaluateTerm(field, makeTerm('source', TermOperator.IsFilled))).toBe(false);
		}

		for (const value of ['text', 0, true, ['selected']]) {
			const field = makeField('source', 'Text', value);
			expect(evaluateTerm(field, makeTerm('source', TermOperator.IsEmpty))).toBe(false);
			expect(evaluateTerm(field, makeTerm('source', TermOperator.IsFilled))).toBe(true);
		}

		const field = makeField('source', 'Text', 'not empty');
		expect(
			evaluateTerm(field, makeTerm('source', TermOperator.IsEmpty), {
				component: { isEmpty: () => true }
			})
		).toBe(true);
		expect(
			evaluateTerm(field, makeTerm('source', TermOperator.IsFilled), {
				component: { isFilled: () => false }
			})
		).toBe(false);
	});

	it('uses another field or a predefined value as the target', () => {
		const source = makeField('source', 'Text', 'match');
		const target = makeField('targetField', 'Text', 'match');
		const term = makeTerm('source', TermOperator.Equals, undefined, {
			valueType: TargetOption.OtherField,
			targetFieldName: 'targetField'
		});
		expect(evaluateTerm(source, term, { fields: [target] })).toBe(true);
		target.htmlAttributes.value = 'different';
		expect(evaluateTerm(source, term, { fields: [target] })).toBe(false);
		expect(evaluateTerm(source, makeTerm('source', TermOperator.Equals, undefined, { valueType: TargetOption.OtherField, targetFieldName: 'missing' }))).toBe(false);

		const predefined = makeTerm('source', TermOperator.Equals, 'match', {
			valueType: TargetOption.PreDefinedValue
		});
		expect(evaluateTerm(source, predefined)).toBe(true);
	});
});

describe('condition matching and evaluation', () => {
	it('supports ALL and ANY match modes, including empty term lists', () => {
		const a = makeField('a', 'Text', 'foo');
		const b = makeField('b', 'Text', 'bar');
		allFields.set([a, b]);
		opts.set({} as BuilderOptions);
		const manager = new ConditionManager();
		const terms = [
			makeTerm('a', TermOperator.Equals, 'foo'),
			makeTerm('b', TermOperator.Equals, 'baz')
		];

		const all = makeCondition({ terms, matchOn: ConditionMatchOn.All });
		expect(manager.TermsAreMet(all, a)).toBe(false);
		const any = makeCondition({ terms, matchOn: ConditionMatchOn.Any });
		expect(manager.TermsAreMet(any, a)).toBe(true);

		const allTrue = makeCondition({
			terms: [makeTerm('a', TermOperator.Equals, 'foo'), makeTerm('b', TermOperator.Equals, 'bar')],
			matchOn: ConditionMatchOn.All
		});
		expect(manager.TermsAreMet(allTrue, a)).toBe(true);

		expect(manager.TermsAreMet(makeCondition({ matchOn: ConditionMatchOn.All }), a)).toBe(true);
		expect(manager.TermsAreMet(makeCondition({ matchOn: ConditionMatchOn.Any }), a)).toBe(false);
	});

	it('supports an override value for the triggering field without changing other terms', () => {
		const a = makeField('a', 'Text', '');
		const b = makeField('b', 'Text', 'bar');
		allFields.set([a, b]);
		opts.set({} as BuilderOptions);
		const manager = new ConditionManager();
		const condition = makeCondition({
			terms: [makeTerm('a', TermOperator.Equals, 'override'), makeTerm('b', TermOperator.Equals, 'bar')],
			matchOn: ConditionMatchOn.All
		});
		expect(manager.TermsAreMet(condition, a, 'override')).toBe(true);
		expect(manager.TermsAreMet(condition, a, 'wrong')).toBe(false);
	});

	it('evaluates actions on field changes and undoes them when terms become false', async () => {
		const { manager, source, target } = await setupAction('yes', makeAction(ConditionActionOption.Show), {
			targetExtra: { hidden: true, htmlAttributes: { disabled: true } }
		});
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);

		await setSourceValue(manager, source, 'no');
		expect(target.hidden).toBe(true);
		expect(target.htmlAttributes.disabled).toBe(true);
		expect(target.htmlAttributes.value).toBeNull();

		await setSourceValue(manager, source, 'yes');
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);
	});

	it('evaluates Hide and restores visibility when the condition becomes false', async () => {
		const { manager, source, target } = await setupAction('yes', makeAction(ConditionActionOption.Hide), {
			targetValue: 'visible value'
		});
		expect(target.hidden).toBe(true);
		expect(target.htmlAttributes.disabled).toBe(true);
		expect(target.htmlAttributes.value).toBeNull();

		await setSourceValue(manager, source, 'no');
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);
	});

	it('evaluates Require and UnRequire actions', async () => {
		const required = await setupAction('yes', makeAction(ConditionActionOption.Require), {
			targetExtra: { htmlAttributes: { required: false } }
		});
		expect(required.target.htmlAttributes.required).toBe(true);
		await setSourceValue(required.manager, required.source, 'no');
		expect(required.target.htmlAttributes.required).toBe(false);

		const unrequired = await setupAction('yes', makeAction(ConditionActionOption.UnRequire), {
			targetExtra: { htmlAttributes: { required: true } }
		});
		expect(unrequired.target.htmlAttributes.required).toBe(false);
		await setSourceValue(unrequired.manager, unrequired.source, 'no');
		expect(unrequired.target.htmlAttributes.required).toBe(true);
	});

	it('evaluates Enable and Disable actions', async () => {
		const disabled = await setupAction('yes', makeAction(ConditionActionOption.Disable), {
			targetExtra: { htmlAttributes: { disabled: false } }
		});
		expect(disabled.target.htmlAttributes.disabled).toBe(true);
		await setSourceValue(disabled.manager, disabled.source, 'no');
		expect(disabled.target.htmlAttributes.disabled).toBe(false);

		const enabled = await setupAction('yes', makeAction(ConditionActionOption.Enable), {
			targetExtra: { htmlAttributes: { disabled: true } }
		});
		expect(enabled.target.htmlAttributes.disabled).toBe(false);
		await setSourceValue(enabled.manager, enabled.source, 'no');
		expect(enabled.target.htmlAttributes.disabled).toBe(true);
	});

	it('evaluates Clear for text, choice fields, and custom components', async () => {
		const text = await setupAction('no', makeAction(ConditionActionOption.Clear), {
			targetValue: 'keep'
		});
		expect(text.target.htmlAttributes.value).toBe('keep');
		await setSourceValue(text.manager, text.source, 'yes');
		expect(text.target.htmlAttributes.value).toBe('');

		const select = await setupAction('no', makeAction(ConditionActionOption.Clear), {
			targetComponentName: 'Select',
			targetValue: ['a'],
			targetExtra: { htmlAttributes: { checked: true } }
		});
		await setSourceValue(select.manager, select.source, 'yes');
		expect(select.target.htmlAttributes.value).toEqual([]);
		expect(select.target.htmlAttributes.checked).toBe(false);

		const customClear = vi.fn();
		const triggerConditionChange = vi.fn();
		const custom = await setupAction('no', makeAction(ConditionActionOption.Clear), {
			targetValue: 'keep'
		});
		componentInstances.set({
			target: { customClear, triggerConditionChange }
		} as never);
		await setSourceValue(custom.manager, custom.source, 'yes');
		expect(customClear).toHaveBeenCalledTimes(1);
		expect(triggerConditionChange).toHaveBeenCalledTimes(1);
		expect(custom.target.htmlAttributes.value).toBe('keep');
	});

	it('evaluates Copy and clears the target on undo', async () => {
		const { manager, source, target } = await setupAction(
			'',
			makeAction(ConditionActionOption.Copy, ['source'], { targetObjectName: 'target' }),
			{ targetValue: '', sourceTerm: makeTerm('source', TermOperator.IsFilled) }
		);
		expect(target.htmlAttributes.value).toBe('');
		await setSourceValue(manager, source, 'copied payload');
		expect(target.htmlAttributes.value).toBe('copied payload');

		await setSourceValue(manager, source, '');
		expect(target.htmlAttributes.value).toBe('');
	});

	it('evaluates Calculation and skips it during initial load', async () => {
		const price = makeField('price', 'Number', 10);
		const qty = makeField('qty', 'Number', 3);
		const total = makeField('total', 'Number', 99);
		const { manager, source } = await setupAction(
			'yes',
			makeAction(ConditionActionOption.Calculation, ['total'], {
				targetObjectName: 'total',
				equation: '{price} * {qty}',
				decimalPlaces: 2
			}),
			{ fields: [price, qty, total] }
		);
		expect(total.htmlAttributes.value).toBe(99);

		await setSourceValue(manager, source, 'no');
		await setSourceValue(manager, source, 'yes');
		expect(total.htmlAttributes.value).toBe(30);
	});

	it('evaluates Calculation custom functions and decimal places', async () => {
		const price = makeField('price', 'Number', 10);
		const qty = makeField('qty', 'Number', 3);
		const total = makeField('total', 'Number', 0);
		const { manager, source } = await setupAction(
			'no',
			makeAction(ConditionActionOption.Calculation, ['total'], {
				targetObjectName: 'total',
				equation: 'imports.Average({price}, {qty})',
				decimalPlaces: 2
			}),
			{ fields: [price, qty, total] }
		);
		await setSourceValue(manager, source, 'yes');
		expect(total.htmlAttributes.value).toBe(6.5);
	});

	it('evaluates ShowMessage only after initial load', async () => {
		const { manager, source } = await setupAction(
			'yes',
			makeAction(ConditionActionOption.ShowMessage, ['message-1'], {
				message: { text: 'Urgent note', type: 'warning', duration: 1000 }
			})
		);
		expect(getToastRegistry().items).toHaveLength(0);

		await setSourceValue(manager, source, 'no');
		await setSourceValue(manager, source, 'yes');
		expect(getToastRegistry().items).toHaveLength(1);
		expect(getToastRegistry().items[0]).toMatchObject({
			message: 'Urgent note',
			type: 'warning',
			closeButton: false
		});
	});

	it('evaluates None without changing the target', async () => {
		const { manager, source, target } = await setupAction(
			'no',
			makeAction(ConditionActionOption.None),
			{ targetValue: 'unchanged', targetExtra: { hidden: false, htmlAttributes: { disabled: false } } }
		);
		await setSourceValue(manager, source, 'yes');
		expect(target.htmlAttributes.value).toBe('unchanged');
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);
	});

	it('undoes actions when an active condition becomes disabled', async () => {
		const source = makeField('source', 'Text', 'no');
		const target = makeField('target', 'Text', 'keep', {
			htmlAttributes: { disabled: false }
		});
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const manager = await boot([source, target], [condition]);
		await setSourceValue(manager, source, 'yes');
		expect(target.hidden).toBe(true);
		expect(target.htmlAttributes.disabled).toBe(true);

		condition.disabled = true;
		await manager.EvaluateConditions(source);
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);
		expect(condition.isActivated).toBe(false);
	});

	it('does not run a disabled condition or undo its actions', async () => {
		const source = makeField('source', 'Text', 'yes');
		const target = makeField('target', 'Text', 'keep', {
			htmlAttributes: { disabled: true }
		});
		const condition = makeCondition({
			disabled: true,
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Hide)]
		});
		const manager = await boot([source, target], [condition]);
		expect(target.htmlAttributes.disabled).toBe(true);
		expect(target.hidden).toBeUndefined();
		expect(condition.isActivated).toBe(false);
		expect(condition.actions[0].isActivated).toBe(false);

		await setSourceValue(manager, source, 'no');
		expect(target.htmlAttributes.disabled).toBe(true);
	});
});

describe('condition tabs and field actions', () => {
	it('evaluates ActivateTab actions', async () => {
		const source = makeField('source', 'Text', 'no');
		const review = makeField('review-field', 'Text', '');
		const onTabChanged = vi.fn();
		const tabs: FormDefinition[] = [
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source] }]
			},
			{
				tab: { id: 'tab-2', label: 'Review', tabOrder: 2 },
				rows: [{ rowID: 1, fields: [review] }]
			}
		];
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.ActivateTab, ['Review'])]
		});
		const manager = await boot([source, review], [condition], {
			tabs,
			opts: { activeTabOrderValue: 1, builderAPIEvents: { onTabChanged } }
		});
		await setSourceValue(manager, source, 'yes');
		expect(get(opts).activeTabOrderValue).toBe(2);
		expect(onTabChanged).toHaveBeenCalledTimes(1);
		expect(onTabChanged.mock.calls[0][0].tab.label).toBe('Review');
	});

	it('evaluates HideTab and ShowTab including hidden fields', async () => {
		const tabElement = addTabElement('Review', 'block');
		const source = makeField('source', 'Text', 'no');
		const review = makeField('review-field', 'Text', 'review value');
		const tabs: FormDefinition[] = [
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source] }]
			},
			{
				tab: { id: 'tab-2', label: 'Review', tabOrder: 2 },
				rows: [{ rowID: 1, fields: [review] }]
			}
		];
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.HideTab, ['Review'])]
		});
		const manager = await boot([source, review], [condition], { tabs });
		await flushAsync();
		expect(tabElement.style.display).toBe('block');
		expect(review.hidden).toBe(false);

		await setSourceValue(manager, source, 'yes');
		expect(tabElement.style.display).toBe('none');
		expect(review.hidden).toBe(true);
		expect(review.htmlAttributes.disabled).toBe(true);
		expect(review.htmlAttributes.value).toBeNull();

		await setSourceValue(manager, source, 'no');
		await flushAsync();
		expect(tabElement.style.display).toBe('block');
		expect(review.hidden).toBe(false);
		expect(review.htmlAttributes.disabled).toBe(false);
	});

	it('evaluates ShowTab and restores hidden tab state', async () => {
		const tabElement = addTabElement('Review', 'none');
		const source = makeField('source', 'Text', 'no');
		const review = makeField('review-field', 'Text', 'review value', {
			hidden: true,
			htmlAttributes: { disabled: true }
		});
		const tabs: FormDefinition[] = [
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source] }]
			},
			{
				tab: { id: 'tab-2', label: 'Review', tabOrder: 2 },
				rows: [{ rowID: 1, fields: [review] }]
			}
		];
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.ShowTab, ['Review'])]
		});
		const manager = await boot([source, review], [condition], { tabs });
		await flushAsync();
		expect(tabElement.style.display).toBe('none');

		await setSourceValue(manager, source, 'yes');
		expect(tabElement.style.display).toBe('block');
		expect(review.hidden).toBe(false);
		expect(review.htmlAttributes.disabled).toBe(false);

		await setSourceValue(manager, source, 'no');
		await flushAsync();
		expect(tabElement.style.display).toBe('none');
		expect(review.hidden).toBe(true);
	});

	it('evaluates SkipToField and activates its tab', async () => {
		const source = makeField('source', 'Text', 'no');
		const review = makeField('review-field', 'Text', '');
		const tabs: FormDefinition[] = [
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source] }]
			},
			{
				tab: { id: 'tab-2', label: 'Review', tabOrder: 2 },
				rows: [{ rowID: 1, fields: [review] }]
			}
		];
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.SkipToField, ['review-field'])]
		});
		const manager = await boot([source, review], [condition], {
			tabs,
			opts: { activeTabOrderValue: 1 }
		});
		await setSourceValue(manager, source, 'yes');
		expect(get(opts).activeTabOrderValue).toBe(2);
		await new Promise((resolve) => setTimeout(resolve, 120));
	});
});

describe('condition conflicts, skips, and serialization', () => {
	it('lets a higher priority active condition block a conflicting lower priority action', async () => {
		const source = makeField('source', 'Text', 'yes');
		const target = makeField('target', 'Text', 'keep', {
			htmlAttributes: { disabled: false }
		});
		const high = makeCondition({
			id: 'high',
			priority: 1,
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Hide, ['target'])]
		});
		const low = makeCondition({
			id: 'low',
			priority: 2,
			terms: [makeTerm('source', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		await boot([source, target], [high, low]);
		expect(target.hidden).toBe(true);
		expect(target.htmlAttributes.disabled).toBe(true);
	});

	it('does not let a non-matching or disabled higher priority condition block a lower action', async () => {
		const source = makeField('source', 'Text', 'go');
		const target = makeField('target', 'Text', 'keep', {
			hidden: true,
			htmlAttributes: { disabled: true }
		});
		const high = makeCondition({
			id: 'high-disabled',
			priority: 1,
			disabled: true,
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Hide, ['target'])]
		});
		const low = makeCondition({
			id: 'low',
			priority: 2,
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		await boot([source, target], [high, low]);
		expect(target.hidden).toBe(false);
		expect(target.htmlAttributes.disabled).toBe(false);

		const source2 = makeField('source', 'Text', 'go');
		const target2 = makeField('target', 'Text', 'keep', {
			hidden: true,
			htmlAttributes: { disabled: true }
		});
		const highNoMatch = makeCondition({
			id: 'high-no-match',
			priority: 1,
			terms: [makeTerm('source', TermOperator.Equals, 'different')],
			actions: [makeAction(ConditionActionOption.Hide, ['target'])]
		});
		const low2 = makeCondition({
			id: 'low-2',
			priority: 2,
			terms: [makeTerm('source', TermOperator.Equals, 'go')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		await boot([source2, target2], [highNoMatch, low2]);
		expect(target2.hidden).toBe(false);
		expect(target2.htmlAttributes.disabled).toBe(false);
	});

	it('keeps an identical active action when another condition becomes false', async () => {
		const a = makeField('a', 'Text', 'yes');
		const b = makeField('b', 'Text', 'yes');
		const target = makeField('target', 'Text', 'keep');
		const first = makeCondition({
			id: 'first',
			terms: [makeTerm('a', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		const second = makeCondition({
			id: 'second',
			terms: [makeTerm('b', TermOperator.Equals, 'yes')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		const manager = await boot([a, b, target], [first, second]);
		expect(target.hidden).toBe(false);

		await setSourceValue(manager, a, 'no');
		expect(target.hidden).toBe(false);

		await setSourceValue(manager, b, 'no');
		expect(target.hidden).toBe(true);
	});

	it('skips evaluation for unchanged values, supports custom values, and forces Table evaluation', async () => {
		const { manager, source, target } = await setupAction(
			'no',
			makeAction(ConditionActionOption.Clear),
			{ targetValue: 'keep' }
		);
		const evaluateSpy = vi.spyOn(manager, 'EvaluateConditions');

		source.htmlAttributes.value = 'no';
		await manager.EvaluateFieldValue(undefined, source);
		expect(evaluateSpy).not.toHaveBeenCalled();
		expect(target.htmlAttributes.value).toBe('keep');

		await manager.EvaluateFieldValue(undefined, source, 'yes');
		expect(
			evaluateSpy.mock.calls.some(([field, override]) => field === source && override === 'yes')
		).toBe(true);
		expect(target.htmlAttributes.value).toBe('');

		const table = makeField('table-field', 'Table', [{ id: 1 }]);
		table.prevValue = [{ id: 1 }];
		allFields.set([table]);
		opts.set({ conditions: [] } as never);
		const tableManager = new ConditionManager();
		const tableSpy = vi.spyOn(tableManager, 'EvaluateConditions');
		await tableManager.EvaluateFieldValue(undefined, table);
		expect(tableSpy).toHaveBeenCalledTimes(1);
	});

	it('detects in-place array mutations for checkbox-style fields', async () => {
		const source = makeField('source', 'Checkbox Group', ['a']);
		const target = makeField('target', 'Text', 'keep', { hidden: true });
		const condition = makeCondition({
			terms: [makeTerm('source', TermOperator.Equals, 'b')],
			actions: [makeAction(ConditionActionOption.Show, ['target'])]
		});
		const manager = await boot([source, target], [condition]);
		expect(target.hidden).toBe(true);

		(source.htmlAttributes.value as string[]).push('b');
		await manager.EvaluateFieldValue(undefined, source);
		expect(target.hidden).toBe(false);
	});

	it('serializes conditions without runtime field references while preserving condition data', async () => {
		const { manager, source } = await setupAction(
			'yes',
			makeAction(ConditionActionOption.Show, ['target'])
		);
		expect(manager.conditions[0].terms[0].field).toBe(source);

		const exported = JSON.parse(DefinitionManager.getData(0));
		expect(exported.conditions).toHaveLength(1);
		expect(exported.conditions[0].terms[0].field).toBeUndefined();
		expect(exported.conditions[0].terms[0].fieldName).toBe('source');
		expect(exported.conditions[0].matchOn).toBe(ConditionMatchOn.All);
		expect(exported.conditions[0].actions[0].action).toBe(ConditionActionOption.Show);
		expect(exported.conditions[0].actions[0].objectNames).toEqual(['target']);
		expect(manager.conditions[0].terms[0].field).toBe(source);
	});

	it('handles fields with no associated conditions and missing condition lists safely', async () => {
		const source = makeField('source', 'Text', 'value');
		const manager = await boot([source], []);
		await expect(manager.EvaluateFieldValue(undefined, source)).resolves.toBeUndefined();
		await expect(manager.EvaluateFieldValue(undefined, source, 'value')).resolves.toBeUndefined();
		expect(JSON.parse(DefinitionManager.getData(0)).conditions).toEqual([]);
	});
});
