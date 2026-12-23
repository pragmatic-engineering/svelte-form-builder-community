import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import DO from '#lib/Conditions/UI/Actions/DO.svelte';
import {
	doActions,
	getAvailableConditionActions,
	getDefaultConditionAction
} from '#lib/Conditions/UI/ConditionUITypes';
import { ActionFactory } from '#lib/Conditions/Actions/ActionFactory';
import { ConditionManager } from '#lib/lib/ConditionManager';
import { validateDefinitions } from '#lib/lib/Validation';
import {
	allFields,
	conditionManager,
	conditionResult,
	importedComponents,
	mainDefinition,
	opts,
	view
} from '#lib/Utils/store';
import {
	ConditionActionOption,
	ConditionMatchOn,
	TermOperator,
	type BuilderOptions,
	type Condition,
	type ConditionAction,
	type Field
} from '#lib/Utils/types';

vi.mock('svelecte', async () => ({
	default: (await import('./SvelecteStub.svelte')).default
}));

const disabledActions = [
	ConditionActionOption.Webhook,
	ConditionActionOption.Redirect,
	ConditionActionOption.CustomFunction,
	ConditionActionOption.ShowResult
];

function textField(id: string, value = ''): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id, value },
		labelAttributes: { label: id },
		dataAttributes: []
	} as Field;
}

function makeAction(action: ConditionActionOption, extra: Partial<ConditionAction> = {}) {
	return { id: `action-${action}`, action, ...extra } as ConditionAction;
}

function makeCondition(actions: ConditionAction[]): Condition {
	return {
		id: 'condition-1',
		priority: 1,
		matchOn: ConditionMatchOn.All,
		terms: [{ id: 'term-1', fieldName: 'source', termOperator: TermOperator.Equals, value: 'yes' }],
		actions
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	allFields.set([]);
	conditionManager.set({} as never);
	conditionResult.set(null);
	importedComponents.set([]);
	mainDefinition.set([]);
	view.set('preview');
	opts.set({ styling: {}, componentOptions: [] } as never);
});

describe('disabledConditionActions', () => {
	it('hides disabled actions in the DO picker and leaves allowed actions available', async () => {
		opts.set({
			styling: {},
			disabledConditionActions: disabledActions
		} as BuilderOptions);
		const { container } = render(DO, { props: { selectedDOAction: ConditionActionOption.Show } });
		await tick();

		const values = [...container.querySelectorAll('option')].map((option) =>
			Number((option as HTMLOptionElement).value)
		);
		for (const action of disabledActions) {
			expect(values).not.toContain(action);
		}
		expect(values).toContain(ConditionActionOption.Show);
		expect(values).toContain(ConditionActionOption.Hide);
		expect(values).toContain(ConditionActionOption.Require);
		expect(values).toContain(ConditionActionOption.Enable);
		expect(values).toContain(ConditionActionOption.Disable);
	});

	it('hides actions disabled by stable string name in the DO picker', async () => {
		opts.set({
			styling: {},
			disabledConditionActions: ['Webhook', 'Redirect']
		} as BuilderOptions);
		const { container } = render(DO, { props: { selectedDOAction: ConditionActionOption.Show } });
		await tick();

		const values = [...container.querySelectorAll('option')].map((option) =>
			Number((option as HTMLOptionElement).value)
		);
		expect(values).not.toContain(ConditionActionOption.Webhook);
		expect(values).not.toContain(ConditionActionOption.Redirect);
		expect(values).toContain(ConditionActionOption.Show);
		expect(values).toContain(ConditionActionOption.CustomFunction);
	});

	it('shows every action when the option is omitted or empty', async () => {
		const allValues = doActions.map((action) => action.value);
		expect(getAvailableConditionActions(undefined).map((action) => action.value)).toEqual(allValues);
		expect(getAvailableConditionActions([]).map((action) => action.value)).toEqual(allValues);

		opts.set({ styling: {} } as BuilderOptions);
		const { container } = render(DO, { props: { selectedDOAction: ConditionActionOption.Show } });
		await tick();
		const values = [...container.querySelectorAll('option')].map((option) =>
			Number((option as HTMLOptionElement).value)
		);
		expect(values).toEqual(allValues);
	});

	it('selects the first allowed action as the default for new actions', () => {
		expect(getDefaultConditionAction(undefined)).toBe(ConditionActionOption.Show);
		expect(
			getDefaultConditionAction([ConditionActionOption.Show, ConditionActionOption.Hide])
		).toBe(ConditionActionOption.Require);
	});

	it('does not run disabled actions during condition evaluation or undo', async () => {
		const handlers = {
			myHook: vi.fn(),
			redirect: vi.fn(),
			webhook: vi.fn(),
			showResult: vi.fn()
		};
		const source = textField('source', 'no');
		const target = textField('target', 'keep');
		target.hidden = true;
		const condition = makeCondition([
			makeAction(ConditionActionOption.Show, { objectNames: ['target'] }),
			makeAction(ConditionActionOption.CustomFunction, { callbackName: 'myHook' }),
			makeAction(ConditionActionOption.Redirect, { url: 'https://example.com/out' }),
			makeAction(ConditionActionOption.Webhook, { url: 'https://example.com/hook' }),
			makeAction(ConditionActionOption.ShowResult, { message: { text: 'Done' } })
		]);

		allFields.set([source, target]);
		mainDefinition.set([
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source, target] }]
			}
		]);
		opts.set({
			activeTabOrderValue: 1,
			formDefinition: [],
			conditions: [condition],
			conditionActionHandlers: handlers,
			disabledConditionActions: disabledActions
		} as BuilderOptions);

		const manager = new ConditionManager();
		conditionManager.set(manager);
		await manager.initFields();
		expect(target.hidden).toBe(true);

		source.htmlAttributes.value = 'yes';
		await manager.EvaluateFieldValue(undefined, source);

		expect(target.hidden).toBe(false);
		expect(handlers.myHook).not.toHaveBeenCalled();
		expect(handlers.redirect).not.toHaveBeenCalled();
		expect(handlers.webhook).not.toHaveBeenCalled();
		expect(handlers.showResult).not.toHaveBeenCalled();
		expect(get(conditionResult)).toBeNull();
		expect(ActionFactory.GetAction({ field: target, objectName: 'target', action: condition.actions[2] }))
			.toBeUndefined();

		source.htmlAttributes.value = 'no';
		await manager.EvaluateFieldValue(undefined, source);
		expect(handlers.myHook).not.toHaveBeenCalled();
		expect(handlers.redirect).not.toHaveBeenCalled();
		expect(handlers.webhook).not.toHaveBeenCalled();
		expect(handlers.showResult).not.toHaveBeenCalled();
	});

	it('runs actions as before when disabledConditionActions is omitted', async () => {
		const handler = vi.fn();
		const source = textField('source', 'no');
		const target = textField('target', 'keep');
		const condition = makeCondition([
			makeAction(ConditionActionOption.CustomFunction, { callbackName: 'myHook' })
		]);

		allFields.set([source, target]);
		opts.set({
			formDefinition: [],
			conditions: [condition],
			conditionActionHandlers: { myHook: handler }
		} as BuilderOptions);

		const manager = new ConditionManager();
		conditionManager.set(manager);
		await manager.initFields();
		source.htmlAttributes.value = 'yes';
		await manager.EvaluateFieldValue(undefined, source);

		expect(handler).toHaveBeenCalledWith(
			expect.objectContaining({ action: condition.actions[0], phase: 'evaluate' })
		);
	});

	it('reports validation errors for conditions that use disabled actions', () => {
		const condition = makeCondition([
			makeAction(ConditionActionOption.Show, { objectNames: ['target'] }),
			makeAction(ConditionActionOption.Webhook, { url: 'https://example.com/hook' }),
			makeAction(ConditionActionOption.ShowResult, { message: { text: 'Done' } })
		]);
		opts.set({
			formDefinition: [],
			conditions: [condition],
			disabledConditionActions: disabledActions
		} as BuilderOptions);

		const errors = validateDefinitions().flatMap((result) => result.errors);
		expect(errors).toEqual([
			'Condition 1 uses disabled action "Send Webhook"',
			'Condition 1 uses disabled action "Show Result Screen"'
		]);

		opts.set({ formDefinition: [], conditions: [condition] } as BuilderOptions);
		expect(validateDefinitions().flatMap((result) => result.errors)).toEqual([]);
	});

	it('accepts string names during condition evaluation, undo, and validation', async () => {
		const handler = vi.fn();
		const source = textField('source', 'no');
		const target = textField('target', 'keep');
		const condition = makeCondition([
			makeAction(ConditionActionOption.Hide, { objectNames: ['target'] }),
			makeAction(ConditionActionOption.CustomFunction, { callbackName: 'myHook' })
		]);

		allFields.set([source, target]);
		mainDefinition.set([
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [source, target] }]
			}
		]);
		opts.set({
			activeTabOrderValue: 1,
			formDefinition: [],
			conditions: [condition],
			conditionActionHandlers: { myHook: handler },
			disabledConditionActions: ['CustomFunction']
		} as BuilderOptions);

		const manager = new ConditionManager();
		conditionManager.set(manager);
		await manager.initFields();

		source.htmlAttributes.value = 'yes';
		await manager.EvaluateFieldValue(undefined, source);
		expect(target.hidden).toBe(true);
		expect(handler).not.toHaveBeenCalled();

		source.htmlAttributes.value = 'no';
		await manager.EvaluateFieldValue(undefined, source);
		expect(target.hidden).toBe(false);
		expect(handler).not.toHaveBeenCalled();

		expect(validateDefinitions().flatMap((result) => result.errors)).toEqual([
			'Condition 1 uses disabled action "Custom Function"'
		]);
	});
});
