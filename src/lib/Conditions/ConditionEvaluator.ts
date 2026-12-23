import {
	actionsToIncompatibleActions,
	getConditionActionLabel,
	isConditionActionDisabled,
	validConditionComponents
} from '#lib/Conditions/UI/ConditionUITypes';
import { conditionActionFromName } from '#lib/Conditions/ConditionEnums';
import {
	ConditionActionOption,
	ConditionMatchOn,
	TargetOption,
	TermOperator,
	type Condition,
	type ConditionAction,
	type ConditionActionName,
	type ConditionEvaluationError,
	type ConditionEvaluationMessage,
	type ConditionEvaluationResult,
	type ConditionFieldState,
	type ConditionTerm,
	type DefinitionValidationInput,
	type EvaluateConditionsOptions,
	type Field,
	type FormComponentsType
} from '#lib/Utils/types';

interface InternalAction extends ConditionAction {
	isActivated?: boolean;
}

interface InternalCondition extends Condition {
	terms: ConditionTerm[];
	actions: InternalAction[];
	isActivated?: boolean;
}

interface InternalFieldState {
	name: string;
	componentName: FormComponentsType | string;
	input: boolean;
	hidden: boolean;
	required: boolean;
	disabled: boolean;
	value: unknown;
	prevValue: unknown;
}

const supportedActions = new Set<ConditionActionOption>([
	ConditionActionOption.Show,
	ConditionActionOption.Hide,
	ConditionActionOption.Require,
	ConditionActionOption.UnRequire,
	ConditionActionOption.Enable,
	ConditionActionOption.Disable,
	ConditionActionOption.ShowMessage
]);

const allActionValues = new Set<number>(
	Object.values(ConditionActionOption).filter(
		(value): value is number => typeof value === 'number'
	)
);

const allTermOperators = new Set<number>(
	Object.values(TermOperator).filter((value): value is number => typeof value === 'number')
);

function isRecord(value: unknown): value is Record<string, any> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.length > 0;
}

function snapshotValue(value: unknown): unknown {
	return Array.isArray(value) ? [...value] : value;
}

function valuesEqual(left: unknown, right: unknown): boolean {
	if (left === right) {
		return true;
	}

	if (Array.isArray(left) && Array.isArray(right)) {
		return left.length === right.length && left.every((value, index) => value === right[index]);
	}

	return false;
}

function isValueEmpty(value: unknown): boolean {
	if (value === undefined || value === null || value === '' || value === false) {
		return true;
	}

	if (Array.isArray(value)) {
		return value.length === 0;
	}

	return false;
}

function hasUserDataAndTargetValue(currentValue: unknown, targetValue: unknown): boolean {
	return !isValueEmpty(currentValue) && !isValueEmpty(targetValue);
}

function looseEquals(left: unknown, right: unknown): boolean {
	// Match the package term behavior, which uses loose equality.
	return left == right;
}

function cloneAction(raw: Record<string, any>): InternalAction {
	return {
		...(raw as ConditionAction),
		objectNames: Array.isArray(raw.objectNames) ? [...raw.objectNames] : raw.objectNames,
		message: isRecord(raw.message) ? { ...raw.message } : raw.message,
		isActivated: false
	} as InternalAction;
}

function collectFieldStates(formDefinition: unknown[], answers: Record<string, unknown>) {
	const states: InternalFieldState[] = [];
	const stateByName = new Map<string, InternalFieldState>();

	for (const definition of formDefinition) {
		if (!isRecord(definition) || !Array.isArray(definition.rows)) {
			continue;
		}

		for (const row of definition.rows) {
			if (!isRecord(row) || !Array.isArray(row.fields)) {
				continue;
			}

			for (const field of row.fields) {
				if (!isRecord(field)) {
					continue;
				}

				const attributes = isRecord(field.htmlAttributes) ? field.htmlAttributes : {};
				const name = isNonEmptyString(attributes.name)
					? attributes.name
					: isNonEmptyString(attributes.id)
						? attributes.id
						: undefined;
				if (!name) {
					continue;
				}

				const componentName = typeof field.componentName === 'string' ? field.componentName : '';
				const input = validConditionComponents.includes(
					componentName as (typeof validConditionComponents)[number]
				);
				const hasAnswer = Object.prototype.hasOwnProperty.call(answers, name);
				const value = hasAnswer ? answers[name] : attributes.value;

				const state: InternalFieldState = {
					name,
					componentName,
					input,
					hidden: field.hidden === true,
					required: attributes.required === true,
					disabled: attributes.disabled === true,
					value,
					prevValue: undefined
				};
				states.push(state);
				if (!stateByName.has(name)) {
					stateByName.set(name, state);
				}
			}
		}
	}

	return { states, stateByName };
}

function parseDefinition(
	definition: DefinitionValidationInput,
	options: EvaluateConditionsOptions,
	addError: (message: string, code: string) => void
): { formDefinition: unknown[]; conditions: unknown[] } {
	let input: unknown = definition;

	if (typeof input === 'string') {
		try {
			input = JSON.parse(input);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			addError(`Definition is not valid JSON: ${message}`, 'invalid-json');
			return { formDefinition: [], conditions: [] };
		}
	}

	let formDefinition: unknown;
	let conditions: unknown;

	if (Array.isArray(input)) {
		formDefinition = input;
		conditions = options.conditions;
	} else if (isRecord(input)) {
		if (Object.prototype.hasOwnProperty.call(input, 'formDefinition')) {
			formDefinition = input.formDefinition;
			conditions = input.conditions !== undefined ? input.conditions : options.conditions;
		} else if (Array.isArray(input.rows)) {
			formDefinition = [input];
			conditions = options.conditions;
		} else {
			addError('Definition must include a formDefinition array', 'invalid-form-definition');
			return { formDefinition: [], conditions: [] };
		}
	} else {
		addError(
			'Definition must be a form definition list, an object, or a JSON string',
			'invalid-form-definition'
		);
		return { formDefinition: [], conditions: [] };
	}

	if (!Array.isArray(formDefinition)) {
		addError('formDefinition must be an array', 'invalid-form-definition');
		formDefinition = [];
	}

	if (conditions === undefined || conditions === null) {
		conditions = [];
	} else if (!Array.isArray(conditions)) {
		addError('conditions must be an array', 'invalid-conditions');
		conditions = [];
	}

	return { formDefinition: formDefinition as unknown[], conditions: conditions as unknown[] };
}

function resolveOptionActionName(value: unknown): ConditionActionOption | undefined {
	if (typeof value === 'number') {
		return allActionValues.has(value) ? (value as ConditionActionOption) : undefined;
	}
	if (typeof value === 'string') {
		return conditionActionFromName(value);
	}
	return undefined;
}

function emptyResult(
	errors: ConditionEvaluationError[],
	messages: ConditionEvaluationMessage[]
): ConditionEvaluationResult {
	return { valid: errors.length === 0, errors, fields: {}, values: {}, messages };
}

/**
 * Evaluate Conditions without a browser, DOM, Svelte stores, or mounted
 * components. Supports Show, Hide, Require, UnRequire, Enable, Disable, and
 * ShowMessage actions. Returns field state, effective values, and messages.
 */
export function evaluateConditions(
	definition: DefinitionValidationInput,
	answers: Record<string, unknown> = {},
	options: EvaluateConditionsOptions = {}
): ConditionEvaluationResult {
	const errors: ConditionEvaluationError[] = [];
	const messages: ConditionEvaluationMessage[] = [];
	const safeOptions = options ?? {};
	const strict = safeOptions.strict !== false;
	const answerRecord = isRecord(answers) ? answers : {};

	const addError = (message: string, code: string) => {
		errors.push({ message, code });
	};
	const addConditionError = (condition: Partial<Condition>, message: string, code: string) => {
		const conditionId = isNonEmptyString(condition.id) ? condition.id : undefined;
		errors.push({
			...(conditionId !== undefined ? { conditionId } : {}),
			message,
			code
		});
	};

	const parsed = parseDefinition(definition, safeOptions, addError);
	if (!parsed.formDefinition.length && errors.length) {
		return emptyResult(errors, messages);
	}

	const { states, stateByName } = collectFieldStates(parsed.formDefinition, answerRecord);

	const allowedActions =
		safeOptions.allowedConditionActions !== undefined
			? new Set(
					safeOptions.allowedConditionActions
						.map(resolveOptionActionName)
						.filter((action): action is ConditionActionOption => action !== undefined)
				)
			: undefined;

	const conditions: InternalCondition[] = [];
	const actionOptions = new Map<InternalAction, ConditionActionOption>();

	for (const rawCondition of parsed.conditions) {
		if (!isRecord(rawCondition)) {
			addError('Each condition must be an object', 'invalid-condition');
			continue;
		}

		const rawTerms = rawCondition.terms;
		const rawActions = rawCondition.actions;
		const internalCondition: InternalCondition = {
			...(rawCondition as Condition),
			terms: [],
			actions: [],
			isActivated: false
		};

		if (!Array.isArray(rawTerms)) {
			addError(
				'Condition terms must be an array',
				'invalid-condition-terms'
			);
		} else {
			for (const rawTerm of rawTerms) {
				if (!isRecord(rawTerm)) {
					addConditionError(
						internalCondition,
						'Each term must be an object',
						'invalid-term'
					);
					continue;
				}
				internalCondition.terms.push({ ...(rawTerm as ConditionTerm) });
			}
		}

		if (!Array.isArray(rawActions)) {
			addError('Condition actions must be an array', 'invalid-condition-actions');
		} else {
			for (const rawAction of rawActions) {
				if (!isRecord(rawAction)) {
					addConditionError(
						internalCondition,
						'Each action must be an object',
						'invalid-action'
					);
					continue;
				}
				internalCondition.actions.push(cloneAction(rawAction));
			}
		}

		conditions.push(internalCondition);

		if (
			internalCondition.matchOn !== ConditionMatchOn.All &&
			internalCondition.matchOn !== ConditionMatchOn.Any &&
			strict
		) {
			addConditionError(
				internalCondition,
				'Condition matchOn must be ConditionMatchOn.Any (0) or ConditionMatchOn.All (1)',
				'invalid-condition-match-on'
			);
		}

		for (const term of internalCondition.terms) {
			if (!isNonEmptyString(term.fieldName)) {
				if (strict) {
					addConditionError(
						internalCondition,
						'Term fieldName is required',
						'missing-term-field'
					);
				}
			} else if (!stateByName.has(term.fieldName) && strict) {
				addConditionError(
					internalCondition,
					`Field "${term.fieldName}" does not exist`,
					'unknown-field'
				);
			}

			if (
				typeof term.termOperator !== 'number' ||
				!allTermOperators.has(Number(term.termOperator))
			) {
				if (strict) {
					addConditionError(
						internalCondition,
						`Invalid term operator "${String(term.termOperator)}"`,
						'invalid-term-operator'
					);
				}
			}

			if (term.valueType === TargetOption.OtherField) {
				if (!isNonEmptyString(term.targetFieldName)) {
					if (strict) {
						addConditionError(
							internalCondition,
							'Other field name is required',
							'missing-target-field'
						);
					}
				} else if (!stateByName.has(term.targetFieldName) && strict) {
					addConditionError(
						internalCondition,
						`Field "${term.targetFieldName}" does not exist`,
						'unknown-target-field'
					);
				}
			}
		}

		for (const action of internalCondition.actions) {
			const rawOption = action.action;
			const option =
				typeof rawOption === 'number' && allActionValues.has(rawOption)
					? (rawOption as ConditionActionOption)
					: undefined;

			if (option === undefined) {
				addConditionError(
					internalCondition,
					`Invalid condition action "${String(rawOption)}"`,
					'invalid-condition-action'
				);
				continue;
			}

			const label = getConditionActionLabel(option);

			if (isConditionActionDisabled(option, safeOptions.disabledConditionActions)) {
				addConditionError(
					internalCondition,
					`Action "${label}" is disabled`,
					'disabled-condition-action'
				);
				continue;
			}

			if (
				option !== ConditionActionOption.None &&
				allowedActions !== undefined &&
				!allowedActions.has(option)
			) {
				addConditionError(
					internalCondition,
					`Action "${label}" is not allowed`,
					'disallowed-condition-action'
				);
				continue;
			}

			if (option !== ConditionActionOption.None && !supportedActions.has(option)) {
				addConditionError(
					internalCondition,
					`Action "${label}" is not supported by evaluateConditions`,
					'unsupported-condition-action'
				);
				continue;
			}

			actionOptions.set(action, option);

			if (option === ConditionActionOption.None || option === ConditionActionOption.ShowMessage) {
				continue;
			}

			const targets = action.objectNames;
			if (!Array.isArray(targets) || targets.length === 0) {
				if (strict) {
					addConditionError(
						internalCondition,
						`Action "${label}" requires at least one target`,
						'missing-action-target'
					);
				}
				continue;
			}

			for (const target of targets) {
				if (!isNonEmptyString(target)) {
					if (strict) {
						addConditionError(
							internalCondition,
							`Action "${label}" has an invalid target`,
							'invalid-action-target'
						);
					}
				} else if (!stateByName.has(target) && strict) {
					addConditionError(
						internalCondition,
						`Field "${target}" does not exist`,
						'unknown-action-target'
					);
				}
			}
		}
	}

	const fieldTermMap = new Map<string, InternalCondition[]>();
	const fieldActionMap = new Map<string, InternalCondition[]>();

	const addToConditionMap = (
		map: Map<string, InternalCondition[]>,
		key: string,
		condition: InternalCondition
	) => {
		const list = map.get(key);
		if (!list) {
			map.set(key, [condition]);
		} else if (!list.includes(condition)) {
			list.push(condition);
		}
	};

	for (const condition of conditions) {
		for (const term of condition.terms) {
			if (isNonEmptyString(term.fieldName)) {
				addToConditionMap(fieldTermMap, term.fieldName, condition);
			}
		}

		for (const action of condition.actions) {
			if (!actionOptions.has(action) || !Array.isArray(action.objectNames)) {
				continue;
			}
			for (const objectName of action.objectNames) {
				if (isNonEmptyString(objectName)) {
					addToConditionMap(fieldActionMap, objectName, condition);
				}
			}
		}
	}

	const getTargetValue = (term: ConditionTerm): unknown => {
		if (term.valueType === TargetOption.OtherField) {
			if (!term.targetFieldName) {
				return undefined;
			}
			return stateByName.get(term.targetFieldName)?.value;
		}
		return term.value;
	};

	const termIsMet = (term: ConditionTerm): boolean => {
		if (!isNonEmptyString(term.fieldName)) {
			return false;
		}
		const source = stateByName.get(term.fieldName);
		if (!source) {
			return false;
		}

		const currentValue = source.value;
		const targetValue = getTargetValue(term);
		const operator = Number(term.termOperator);

		switch (operator) {
			case TermOperator.Equals: {
				if (Array.isArray(currentValue)) {
					return currentValue.some((value) => looseEquals(value, targetValue));
				}
				return looseEquals(currentValue, targetValue);
			}
			case TermOperator.NotEquals:
				if (Array.isArray(currentValue)) {
					return !currentValue.some((value) => looseEquals(value, targetValue));
				}
				return !looseEquals(currentValue, targetValue);
			case TermOperator.StartsWith:
				return (
					hasUserDataAndTargetValue(currentValue, targetValue) &&
					String(currentValue).startsWith(String(targetValue))
				);
			case TermOperator.NotStartsWith:
				return !(
					hasUserDataAndTargetValue(currentValue, targetValue) &&
					String(currentValue).startsWith(String(targetValue))
				);
			case TermOperator.EndsWith:
				return (
					hasUserDataAndTargetValue(currentValue, targetValue) &&
					String(currentValue).endsWith(String(targetValue))
				);
			case TermOperator.NotEndsWith:
				return !(
					hasUserDataAndTargetValue(currentValue, targetValue) &&
					String(currentValue).endsWith(String(targetValue))
				);
			case TermOperator.Contains: {
				if (!hasUserDataAndTargetValue(currentValue, targetValue)) {
					return false;
				}
				if (Array.isArray(currentValue)) {
					return currentValue.includes(targetValue as string);
				}
				return String(currentValue).includes(String(targetValue));
			}
			case TermOperator.DoesNotContain: {
				if (!hasUserDataAndTargetValue(currentValue, targetValue)) {
					return true;
				}
				if (Array.isArray(currentValue)) {
					return !currentValue.includes(targetValue as string);
				}
				return !String(currentValue).includes(String(targetValue));
			}
			case TermOperator.GreaterThan: {
				if (
					currentValue === undefined ||
					currentValue === null ||
					currentValue === '' ||
					targetValue === undefined ||
					targetValue === null ||
					targetValue === ''
				) {
					return false;
				}
				const targetNumber = Number(targetValue);
				const currNumber = Number(currentValue);
				if (Number.isNaN(targetNumber) || Number.isNaN(currNumber)) {
					return false;
				}
				return currNumber > targetNumber;
			}
			case TermOperator.LessThan: {
				if (
					currentValue === undefined ||
					currentValue === null ||
					currentValue === '' ||
					targetValue === undefined ||
					targetValue === null ||
					targetValue === ''
				) {
					return false;
				}
				const targetNumber = Number(targetValue);
				const currNumber = Number(currentValue);
				if (Number.isNaN(targetNumber) || Number.isNaN(currNumber)) {
					return false;
				}
				return currNumber < targetNumber;
			}
			case TermOperator.Before: {
				if (
					!targetValue ||
					currentValue === undefined ||
					currentValue === null ||
					currentValue === ''
				) {
					return false;
				}
				const targetDate = new Date(targetValue as string);
				const selectedDate = new Date(currentValue as string);
				if (Number.isNaN(targetDate.getTime()) || Number.isNaN(selectedDate.getTime())) {
					return false;
				}
				return selectedDate < targetDate;
			}
			case TermOperator.After: {
				if (
					!targetValue ||
					currentValue === undefined ||
					currentValue === null ||
					currentValue === ''
				) {
					return false;
				}
				const targetDate = new Date(targetValue as string);
				const selectedDate = new Date(currentValue as string);
				if (Number.isNaN(targetDate.getTime()) || Number.isNaN(selectedDate.getTime())) {
					return false;
				}
				return selectedDate > targetDate;
			}
			case TermOperator.IsFilled:
				return !isValueEmpty(currentValue);
			case TermOperator.IsEmpty:
				return isValueEmpty(currentValue);
			default:
				return false;
		}
	};

	const termsAreMet = (condition: InternalCondition): boolean => {
		if (condition.matchOn === ConditionMatchOn.All) {
			return condition.terms.every((term) => termIsMet(term));
		}
		return condition.terms.some((term) => termIsMet(term));
	};

	let evaluationDepth = 0;
	let loopErrorReported = false;

	const evaluateFieldAction = (
		option: ConditionActionOption,
		state: InternalFieldState
	): void => {
		switch (option) {
			case ConditionActionOption.Show:
				state.hidden = false;
				triggerFieldChanged(state);
				if (state.input) {
					state.disabled = false;
					triggerFieldChanged(state);
				}
				break;
			case ConditionActionOption.Hide:
				state.hidden = true;
				if (state.input && state.value !== undefined) {
					state.value = null;
				}
				triggerFieldChanged(state);
				if (state.input) {
					state.disabled = true;
					triggerFieldChanged(state);
				}
				break;
			case ConditionActionOption.Require:
				state.required = true;
				triggerFieldChanged(state);
				break;
			case ConditionActionOption.UnRequire:
				state.required = false;
				triggerFieldChanged(state);
				break;
			case ConditionActionOption.Enable:
				state.disabled = false;
				triggerFieldChanged(state);
				break;
			case ConditionActionOption.Disable:
				state.disabled = true;
				triggerFieldChanged(state);
				break;
		}
	};

	const undoFieldAction = (
		option: ConditionActionOption,
		state: InternalFieldState
	): void => {
		switch (option) {
			case ConditionActionOption.Show:
				evaluateFieldAction(ConditionActionOption.Hide, state);
				break;
			case ConditionActionOption.Hide:
				evaluateFieldAction(ConditionActionOption.Show, state);
				break;
			case ConditionActionOption.Require:
				evaluateFieldAction(ConditionActionOption.UnRequire, state);
				break;
			case ConditionActionOption.UnRequire:
				evaluateFieldAction(ConditionActionOption.Require, state);
				break;
			case ConditionActionOption.Enable:
				evaluateFieldAction(ConditionActionOption.Disable, state);
				break;
			case ConditionActionOption.Disable:
				evaluateFieldAction(ConditionActionOption.Enable, state);
				break;
		}
	};

	const evaluateShowMessage = (action: InternalAction): void => {
		const message = action.message;
		if (!message || typeof message.text !== 'string' || !message.text) {
			return;
		}
		messages.push({
			text: message.text,
			type: message.type ?? 'info',
			...(message.duration !== undefined ? { duration: message.duration } : {})
		});
	};

	const actionsAreIncompatible = (
		inputOption: ConditionActionOption,
		higherOption: ConditionActionOption
	): boolean => {
		const incompatible = actionsToIncompatibleActions[higherOption];
		if (!incompatible) {
			return false;
		}
		return incompatible.includes(inputOption);
	};

	const hasConflictWithHigherPriority = (
		inputCondition: InternalCondition,
		objectName: string,
		inputOption: ConditionActionOption
	): boolean => {
		for (const condition of fieldActionMap.get(objectName) ?? []) {
			if (
				condition === inputCondition ||
				(condition.id !== undefined && condition.id === inputCondition.id) ||
				condition.disabled
			) {
				continue;
			}

			if (condition.priority < inputCondition.priority) {
				if (!termsAreMet(condition)) {
					continue;
				}
				for (const action of condition.actions) {
					const option = actionOptions.get(action);
					if (option === undefined) {
						continue;
					}
					if (!action.objectNames?.includes(objectName)) {
						continue;
					}
					if (actionsAreIncompatible(inputOption, option)) {
						return true;
					}
				}
			}
		}
		return false;
	};

	const identicalActionActivated = (
		inputAction: InternalAction,
		associatedConditions: InternalCondition[],
		objectName: string
	): boolean => {
		const inputOption = actionOptions.get(inputAction);
		if (inputOption === undefined) {
			return false;
		}

		for (const condition of associatedConditions) {
			for (const action of condition.actions) {
				if (!action.isActivated) {
					continue;
				}
				if (inputAction.id == action.id) {
					continue;
				}
				const option = actionOptions.get(action);
				if (option === undefined || inputOption != option) {
					continue;
				}
				if (action.objectNames && !action.objectNames.includes(objectName)) {
					continue;
				}
				return true;
			}
		}
		return false;
	};

	const undoActions = (condition: InternalCondition, termsMet: boolean): void => {
		for (const action of condition.actions) {
			const option = actionOptions.get(action);
			if (option === undefined) {
				continue;
			}

			if (option === ConditionActionOption.None) {
				continue;
			}

			if (option === ConditionActionOption.ShowMessage) {
				if (!termsMet) {
					action.isActivated = false;
					condition.isActivated = false;
				}
				continue;
			}

			if (!Array.isArray(action.objectNames)) {
				continue;
			}

			for (const objectName of action.objectNames) {
				if (!termsMet) {
					if (
						!identicalActionActivated(
							action,
							fieldActionMap.get(objectName) ?? [],
							objectName
						)
					) {
						const state = stateByName.get(objectName);
						if (state) {
							undoFieldAction(option, state);
						}
					}
					action.isActivated = false;
					condition.isActivated = false;
				}
			}
		}
	};

	const evaluateActions = (condition: InternalCondition, termsMet: boolean): void => {
		condition.isActivated = termsMet;

		for (const action of condition.actions) {
			const option = actionOptions.get(action);
			if (option === undefined) {
				continue;
			}

			action.isActivated = termsMet;
			if (!termsMet) {
				continue;
			}

			if (option === ConditionActionOption.None) {
				continue;
			}

			if (option === ConditionActionOption.ShowMessage) {
				if (Array.isArray(action.objectNames) && action.objectNames.length > 0) {
					for (const objectName of action.objectNames) {
						if (!hasConflictWithHigherPriority(condition, objectName, option)) {
							evaluateShowMessage(action);
						}
					}
				} else {
					evaluateShowMessage(action);
				}
				continue;
			}

			for (const objectName of action.objectNames ?? []) {
				if (hasConflictWithHigherPriority(condition, objectName, option)) {
					continue;
				}
				const state = stateByName.get(objectName);
				if (!state) {
					continue;
				}
				evaluateFieldAction(option, state);
			}
		}
	};

	const evaluateAssociatedConditions = (associatedConditions: InternalCondition[]): void => {
		const conditionToTermIsMet = new Map<InternalCondition, boolean>();

		for (const condition of associatedConditions) {
			if (condition.disabled) {
				const wasActivated =
					condition.isActivated || condition.actions.some((action) => action.isActivated);
				if (wasActivated) {
					undoActions(condition, false);
				}
				conditionToTermIsMet.set(condition, false);
				condition.isActivated = false;
				for (const action of condition.actions) {
					action.isActivated = false;
				}
				continue;
			}

			const termsMet = termsAreMet(condition);
			conditionToTermIsMet.set(condition, termsMet);
			evaluateActions(condition, termsMet);
		}

		for (const condition of associatedConditions) {
			if (condition.disabled) {
				continue;
			}
			undoActions(condition, conditionToTermIsMet.get(condition) ?? false);
		}
	};

	const evaluateConditionsForField = (fieldName: string): void => {
		const associatedConditions = fieldTermMap.get(fieldName);
		if (!associatedConditions) {
			return;
		}
		evaluateAssociatedConditions(associatedConditions);
	};

	const triggerFieldChanged = (state: InternalFieldState): void => {
		const forcedEvaluate = state.componentName === 'Table';
		if (!forcedEvaluate && valuesEqual(state.prevValue, state.value)) {
			return;
		}

		state.prevValue = snapshotValue(state.value);

		if (evaluationDepth >= 100) {
			if (!loopErrorReported) {
				loopErrorReported = true;
				addError(
					'Condition evaluation exceeded the maximum cascade depth',
					'condition-evaluation-loop'
				);
			}
			return;
		}

		evaluationDepth++;
		try {
			evaluateConditionsForField(state.name);
		} finally {
			evaluationDepth--;
		}
	};

	// Match ConditionManager.initFields(): each condition is evaluated for each
	// term source field, in condition order.
	for (const condition of conditions) {
		for (const term of condition.terms) {
			if (!isNonEmptyString(term.fieldName)) {
				continue;
			}
			const triggerState = stateByName.get(term.fieldName);
			if (!triggerState) {
				continue;
			}
			triggerState.prevValue = snapshotValue(triggerState.value);
			evaluateConditionsForField(triggerState.name);
		}
	}

	// Conditions with no term sources are not triggered by a field change.
	// Evaluate them once so ALL (true) and ANY (false) still work.
	for (const condition of conditions) {
		if (condition.terms.length !== 0) {
			continue;
		}
		if (condition.disabled) {
			const wasActivated =
				condition.isActivated || condition.actions.some((action) => action.isActivated);
			if (wasActivated) {
				undoActions(condition, false);
			}
			condition.isActivated = false;
			for (const action of condition.actions) {
				action.isActivated = false;
			}
			continue;
		}
		const termsMet = termsAreMet(condition);
		evaluateActions(condition, termsMet);
		undoActions(condition, termsMet);
	}

	const fields: Record<string, ConditionFieldState> = {};
	const values: Record<string, unknown> = {};
	for (const state of states) {
		if (!state.input || Object.prototype.hasOwnProperty.call(fields, state.name)) {
			continue;
		}
		fields[state.name] = {
			visible: !state.hidden,
			required: state.required === true,
			disabled: state.disabled === true
		};
		values[state.name] = state.value;
	}

	return {
		valid: errors.length === 0,
		errors,
		fields,
		values,
		messages
	};
}
