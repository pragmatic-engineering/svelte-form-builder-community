import {
	doActions,
	getConditionActionLabel,
	GetOperatorsForComponent,
	isConditionActionDisabled,
	termToFriendlyNames,
	validConditionComponents
} from '#lib/Conditions/UI/ConditionUITypes';
import {
	ConditionActionOption,
	ConditionMatchOn,
	FormComponents,
	TargetOption,
	TermOperator,
	type Condition,
	type ConditionAction,
	type ConditionTerm,
	type DefinitionValidationError,
	type DefinitionValidationInput,
	type DefinitionValidationResult,
	type Field,
	type FieldInfo,
	type FormComponentsType,
	type FormTab,
	type ValidateDefinitionOptions,
	type ValidationResult
} from '#lib/Utils/types';

interface FieldReference {
	field: Field;
	path: string;
}

interface ValidationContext {
	options: ValidateDefinitionOptions;
	errors: DefinitionValidationError[];
	fieldsByName: Map<string, FieldReference>;
	fieldIdPaths: Map<string, string>;
	fieldNamePaths: Map<string, string>;
	tabLabels: Set<string>;
	tabIdPaths: Map<string, string>;
}

const termOperators = Object.values(TermOperator).filter(
	(value): value is TermOperator => typeof value === 'number'
);
const conditionMatchOnValues = Object.values(ConditionMatchOn).filter(
	(value): value is ConditionMatchOn => typeof value === 'number'
);
const targetOptions = Object.values(TargetOption).filter(
	(value): value is TargetOption => typeof value === 'number'
);
const actionOptions = doActions.map((item) => Number(item.value));
const fieldTargetActions: ConditionActionOption[] = [
	ConditionActionOption.Show,
	ConditionActionOption.Hide,
	ConditionActionOption.Require,
	ConditionActionOption.UnRequire,
	ConditionActionOption.Enable,
	ConditionActionOption.Disable,
	ConditionActionOption.Clear,
	ConditionActionOption.SkipToField,
	ConditionActionOption.FocusField
];
const tabTargetActions: ConditionActionOption[] = [
	ConditionActionOption.ShowTab,
	ConditionActionOption.HideTab,
	ConditionActionOption.ActivateTab
];

function isRecord(value: unknown): value is Record<string, any> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function addError(
	context: ValidationContext,
	path: string,
	message: string,
	code?: string
): void {
	context.errors.push({ path, message, ...(code ? { code } : {}) });
}

/**
 * Validate a plain form definition without a browser, DOM, Svelte stores, or
 * a mounted FormBuilder. Accepts a FormDefinition list, an exported definition
 * object with formDefinition and conditions, or a JSON string.
 */
export function validateDefinition(
	definition: DefinitionValidationInput,
	options: ValidateDefinitionOptions = {}
): DefinitionValidationResult {
	const errors: DefinitionValidationError[] = [];
	const context: ValidationContext = {
		options: options ?? {},
		errors,
		fieldsByName: new Map(),
		fieldIdPaths: new Map(),
		fieldNamePaths: new Map(),
		tabLabels: new Set(),
		tabIdPaths: new Map()
	};

	let input: unknown = definition;
	if (typeof input === 'string') {
		try {
			input = JSON.parse(input);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			addError(context, 'definition', `Definition is not valid JSON: ${message}`, 'invalid-json');
			return { valid: false, errors };
		}
	}

	let formDefinition: unknown;
	let conditions: unknown;
	if (Array.isArray(input)) {
		formDefinition = input;
		conditions = context.options.conditions;
	} else if (isRecord(input)) {
		if (Object.prototype.hasOwnProperty.call(input, 'formDefinition')) {
			formDefinition = input.formDefinition;
			conditions =
				input.conditions !== undefined ? input.conditions : context.options.conditions;
		} else if (Array.isArray(input.rows)) {
			formDefinition = [input];
			conditions = context.options.conditions;
		} else {
			addError(
				context,
				'formDefinition',
				'formDefinition must be an array',
				'invalid-form-definition'
			);
			return { valid: false, errors };
		}
	} else {
		addError(
			context,
			'formDefinition',
			'Definition must be a form definition list, an object, or a JSON string',
			'invalid-form-definition'
		);
		return { valid: false, errors };
	}

	if (!Array.isArray(formDefinition)) {
		addError(
			context,
			'formDefinition',
			'formDefinition must be an array',
			'invalid-form-definition'
		);
	} else {
		validateFormDefinition(formDefinition, context);
	}

	validateConditions(conditions, context);

	return { valid: errors.length === 0, errors };
}

function validateFormDefinition(definitions: unknown[], context: ValidationContext): void {
	definitions.forEach((definition, definitionIndex) => {
		const base = `formDefinition[${definitionIndex}]`;
		if (!isRecord(definition)) {
			addError(context, base, 'Each form definition must be an object', 'invalid-definition');
			return;
		}

		const tab = definition.tab;
		if (tab !== undefined && tab !== null) {
			validateTab(tab, `${base}.tab`, context);
		}

		if (!Array.isArray(definition.rows)) {
			addError(context, `${base}.rows`, 'rows must be an array', 'invalid-rows');
			return;
		}

		const rowIdPaths = new Map<string, string>();
		definition.rows.forEach((row, rowIndex) => {
			const rowPath = `${base}.rows[${rowIndex}]`;
			if (!isRecord(row)) {
				addError(context, rowPath, 'Each row must be an object', 'invalid-row');
				return;
			}

			if (typeof row.rowID !== 'number' || !Number.isFinite(row.rowID)) {
				addError(
					context,
					`${rowPath}.rowID`,
					'rowID must be a finite number',
					'invalid-row-id'
				);
			} else {
				const rowId = String(row.rowID);
				const existing = rowIdPaths.get(rowId);
				if (existing) {
					addError(
						context,
						`${rowPath}.rowID`,
						`Duplicate rowID "${rowId}" in this tab`,
						'duplicate-row-id'
					);
				} else {
					rowIdPaths.set(rowId, `${rowPath}.rowID`);
				}
			}

			if (!Array.isArray(row.fields)) {
				addError(context, `${rowPath}.fields`, 'fields must be an array', 'invalid-fields');
				return;
			}

			row.fields.forEach((field, fieldIndex) => {
				validateField(
					field,
					`${rowPath}.fields[${fieldIndex}]`,
					context,
					definition.tab as FormTab | undefined,
					rowIndex,
					fieldIndex
				);
			});
		});
	});
}

function validateTab(tab: unknown, path: string, context: ValidationContext): void {
	if (!isRecord(tab)) {
		addError(context, path, 'tab must be an object', 'invalid-tab');
		return;
	}

	if (!isNonEmptyString(tab.id)) {
		addError(context, `${path}.id`, 'Tab id is required', 'missing-tab-id');
	} else {
		const existing = context.tabIdPaths.get(tab.id);
		if (existing) {
			addError(context, `${path}.id`, `Duplicate tab id "${tab.id}"`, 'duplicate-tab-id');
		} else {
			context.tabIdPaths.set(tab.id, `${path}.id`);
		}
	}

	if (!isNonEmptyString(tab.label)) {
		addError(context, `${path}.label`, 'Tab label is required', 'missing-tab-label');
	} else {
		context.tabLabels.add(tab.label);
	}

	if (typeof tab.tabOrder !== 'number' || !Number.isFinite(tab.tabOrder) || tab.tabOrder <= 0) {
		addError(
			context,
			`${path}.tabOrder`,
			'Tab tabOrder must be a positive number',
			'invalid-tab-order'
		);
	}

	if (tab.dataAttributes !== undefined) {
		validateDataAttributesShape(tab.dataAttributes, `${path}.dataAttributes`, context);
	}
}

function validateField(
	field: unknown,
	path: string,
	context: ValidationContext,
	tab: FormTab | undefined,
	rowIndex: number,
	fieldIndex: number
): void {
	if (!isRecord(field)) {
		addError(context, path, 'Each field must be an object', 'invalid-field');
		return;
	}

	const componentName = field.componentName;
	let knownComponent: FormComponentsType | undefined;
	if (!isNonEmptyString(componentName)) {
		addError(
			context,
			`${path}.componentName`,
			'componentName is required',
			'missing-component-name'
		);
	} else if (!FormComponents.includes(componentName as FormComponentsType)) {
		addError(
			context,
			`${path}.componentName`,
			`Unknown component "${componentName}"`,
			'unknown-component'
		);
	} else {
		knownComponent = componentName as FormComponentsType;
		const disabledComponents = [
			...(context.options.disableComponents ?? []),
			...(context.options.disabledComponents ?? [])
		];
		if (disabledComponents.includes(knownComponent)) {
			addError(
				context,
				`${path}.componentName`,
				`Component "${componentName}" is disabled`,
				'disabled-component'
			);
		}
	}

	if (!isRecord(field.htmlAttributes)) {
		addError(
			context,
			`${path}.htmlAttributes`,
			'htmlAttributes must be an object',
			'invalid-html-attributes'
		);
	} else {
		const attributes = field.htmlAttributes;
		if (!isNonEmptyString(attributes.id)) {
			addError(
				context,
				`${path}.htmlAttributes.id`,
				'Field id is required',
				'missing-field-id'
			);
		} else {
			const existing = context.fieldIdPaths.get(attributes.id);
			if (existing) {
				addError(
					context,
					`${path}.htmlAttributes.id`,
					`Duplicate field id "${attributes.id}"`,
					'duplicate-field-id'
				);
			} else {
				context.fieldIdPaths.set(attributes.id, `${path}.htmlAttributes.id`);
			}
		}

		if (
			attributes.name !== undefined &&
			(!isNonEmptyString(attributes.name) || attributes.name !== attributes.name.trim())
		) {
			addError(
				context,
				`${path}.htmlAttributes.name`,
				'Field name must be a non-empty string',
				'invalid-field-name'
			);
		}

		const referenceName = isNonEmptyString(attributes.name)
			? attributes.name
			: isNonEmptyString(attributes.id)
				? attributes.id
				: undefined;
		if (referenceName) {
			const existingName = context.fieldNamePaths.get(referenceName);
			if (existingName) {
				addError(
					context,
					isNonEmptyString(attributes.name)
						? `${path}.htmlAttributes.name`
						: `${path}.htmlAttributes.id`,
					`Duplicate field name "${referenceName}"`,
					'duplicate-field-name'
				);
			} else {
				context.fieldNamePaths.set(
					referenceName,
					isNonEmptyString(attributes.name)
						? `${path}.htmlAttributes.name`
						: `${path}.htmlAttributes.id`
				);
				context.fieldsByName.set(referenceName, { field: field as Field, path });
			}
		}

		validateHtmlAttributeLimits(attributes, path, context);
	}

	if (!isRecord(field.labelAttributes)) {
		addError(
			context,
			`${path}.labelAttributes.label`,
			'Field label is required',
			'missing-field-label'
		);
	} else if (typeof field.labelAttributes.label !== 'string') {
		addError(
			context,
			`${path}.labelAttributes.label`,
			'Field label is required',
			'missing-field-label'
		);
	} else if (
		knownComponent !== 'Paragraph' &&
		field.labelAttributes.label.trim().length === 0
	) {
		addError(
			context,
			`${path}.labelAttributes.label`,
			'Field label is required',
			'missing-field-label'
		);
	}

	if (field.dataAttributes !== undefined) {
		validateDataAttributesShape(field.dataAttributes, `${path}.dataAttributes`, context);
	}

	if (field.choiceConfiguration !== undefined) {
		if (!isRecord(field.choiceConfiguration)) {
			addError(
				context,
				`${path}.choiceConfiguration`,
				'choiceConfiguration must be an object',
				'invalid-choice-configuration'
			);
		} else if (field.choiceConfiguration.choices !== undefined) {
			validateChoices(
				field.choiceConfiguration.choices,
				`${path}.choiceConfiguration.choices`,
				context
			);
		}
	}

	if (knownComponent === 'Matrix' && isRecord(field.customAttribute)) {
		if (isRecord(field.customAttribute.rows)) {
			validateChoices(
				field.customAttribute.rows.choices,
				`${path}.customAttribute.rows.choices`,
				context
			);
		}
		if (isRecord(field.customAttribute.columns)) {
			validateChoices(
				field.customAttribute.columns.choices,
				`${path}.customAttribute.columns.choices`,
				context
			);
		}
	}

	validateComponentLimits(field as Field, knownComponent, path, context);

	const componentOptions = context.options.componentOptions?.find(
		(item) => item?.componentName === knownComponent
	);
	if (componentOptions?.validateDefinition) {
		try {
			const fieldInfo: FieldInfo = {
				field: field as Field,
				row: rowIndex,
				fieldIndex,
				tab: tab as FormTab,
				componentImport: { component: undefined, componentOptions }
			};
			const hookResult = componentOptions.validateDefinition(fieldInfo);
			for (const message of extractHookErrors(hookResult)) {
				addError(context, path, message, 'component-validation');
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			addError(context, path, `Component validation failed: ${message}`, 'validation-hook-error');
		}
	}
}

function extractHookErrors(result: ValidationResult): string[] {
	if (!result) {
		return [];
	}
	if (Array.isArray(result)) {
		return result.flatMap((item) => item?.errors ?? []);
	}
	return result.errors ?? [];
}

function validateHtmlAttributeLimits(
	attributes: Record<string, any>,
	fieldPath: string,
	context: ValidationContext
): void {
	const min = attributes.min;
	const max = attributes.max;
	if (typeof min === 'number' && typeof max === 'number' && min > max) {
		addError(
			context,
			`${fieldPath}.htmlAttributes.max`,
			'max must be greater than or equal to min',
			'invalid-range'
		);
	}

	const minlength = attributes.minlength;
	const maxlength = attributes.maxlength;
	if (typeof minlength === 'number' && minlength < 0) {
		addError(
			context,
			`${fieldPath}.htmlAttributes.minlength`,
			'minlength must be zero or greater',
			'invalid-length'
		);
	}
	if (typeof maxlength === 'number' && maxlength < 0) {
		addError(
			context,
			`${fieldPath}.htmlAttributes.maxlength`,
			'maxlength must be zero or greater',
			'invalid-length'
		);
	}
	if (typeof minlength === 'number' && typeof maxlength === 'number' && minlength > maxlength) {
		addError(
			context,
			`${fieldPath}.htmlAttributes.maxlength`,
			'maxlength must be greater than or equal to minlength',
			'invalid-length'
		);
	}
}

function validateDataAttributesShape(
	dataAttributes: unknown,
	path: string,
	context: ValidationContext
): void {
	if (!Array.isArray(dataAttributes)) {
		addError(context, path, 'dataAttributes must be an array', 'invalid-data-attributes');
		return;
	}
	dataAttributes.forEach((attribute, index) => {
		if (!isRecord(attribute)) {
			addError(
				context,
				`${path}[${index}]`,
				'Each data attribute must be an object',
				'invalid-data-attribute'
			);
			return;
		}
		if (!isNonEmptyString(attribute.name)) {
			addError(
				context,
				`${path}[${index}].name`,
				'Data attribute name is required',
				'missing-data-attribute-name'
			);
		}
	});
}

function getDataAttributeEntry(field: Field, name: string) {
	if (!Array.isArray(field.dataAttributes)) {
		return undefined;
	}
	const index = field.dataAttributes.findIndex((attribute) => attribute?.name === name);
	if (index === -1) {
		return undefined;
	}
	return { attribute: field.dataAttributes[index], index };
}

function validateNumericDataAttribute(
	field: Field,
	fieldPath: string,
	context: ValidationContext,
	name: string,
	rule: {
		label: string;
		code: string;
		integer?: boolean;
		min?: number;
		exclusiveMin?: boolean;
		max?: number;
	}
): void {
	const entry = getDataAttributeEntry(field, name);
	if (!entry) {
		return;
	}
	const raw = entry.attribute.value;
	if (raw === undefined || raw === null || raw === '') {
		return;
	}
	const value = Number(raw);
	const path = `${fieldPath}.dataAttributes[${entry.index}].value`;
	const min = rule.min ?? 0;
	const belowMin = rule.exclusiveMin ? value <= min : value < min;
	if (
		!Number.isFinite(value) ||
		belowMin ||
		(rule.integer && !Number.isInteger(value)) ||
		(rule.max !== undefined && value > rule.max)
	) {
		const limitParts: string[] = [];
		if (rule.integer) {
			limitParts.push('an integer');
		}
		if (rule.exclusiveMin) {
			limitParts.push(`greater than ${min}`);
		} else if (min > 0) {
			limitParts.push(`${min} or greater`);
		}
		if (rule.max !== undefined) {
			limitParts.push(`${rule.max} or less`);
		}
		const detail = limitParts.length ? ` and ${limitParts.join(' and ')}` : '';
		addError(context, path, `${rule.label} must be a number${detail}`, rule.code);
	}
}

function validateComponentLimits(
	field: Field,
	componentName: FormComponentsType | undefined,
	fieldPath: string,
	context: ValidationContext
): void {
	if (componentName === 'Section') {
		validateNumericDataAttribute(field, fieldPath, context, 'maxItems', {
			label: 'Section maxItems',
			code: 'invalid-max-items',
			integer: true,
			min: 0
		});
	}
	if (componentName === 'File Upload') {
		validateNumericDataAttribute(field, fieldPath, context, 'maxFileSizeMB', {
			label: 'File Upload maxFileSizeMB',
			code: 'invalid-max-file-size',
			exclusiveMin: true,
			min: 0
		});
	}
	if (componentName === 'Table') {
		validateNumericDataAttribute(field, fieldPath, context, 'minRequiredRows', {
			label: 'Table minRequiredRows',
			code: 'invalid-min-required-rows',
			integer: true,
			min: 0
		});
	}
	if (componentName === 'Stars') {
		validateNumericDataAttribute(field, fieldPath, context, 'countStars', {
			label: 'Stars countStars',
			code: 'invalid-star-count',
			integer: true,
			min: 1
		});
		validateNumericDataAttribute(field, fieldPath, context, 'ratingStep', {
			label: 'Stars ratingStep',
			code: 'invalid-rating-step',
			exclusiveMin: true,
			min: 0
		});
	}
}

function validateChoices(choices: unknown, path: string, context: ValidationContext): void {
	if (!Array.isArray(choices)) {
		addError(context, path, 'choices must be an array', 'invalid-choices');
		return;
	}

	const seenValues = new Map<string, string>();
	choices.forEach((choice, index) => {
		const choicePath = `${path}[${index}]`;
		if (!isRecord(choice)) {
			addError(context, choicePath, 'Each choice must be an object', 'invalid-choice');
			return;
		}
		if (!isNonEmptyString(choice.label)) {
			addError(
				context,
				`${choicePath}.label`,
				'Choice label is required',
				'missing-choice-label'
			);
		}
		const value = choice.value;
		if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
			addError(
				context,
				`${choicePath}.value`,
				'Choice value is required',
				'missing-choice-value'
			);
			return;
		}
		const key = String(value);
		const existing = seenValues.get(key);
		if (existing) {
			addError(
				context,
				`${choicePath}.value`,
				`Duplicate choice value "${key}"`,
				'duplicate-choice-value'
			);
		} else {
			seenValues.set(key, `${choicePath}.value`);
		}
	});
}

function validateConditions(conditions: unknown, context: ValidationContext): void {
	if (conditions === undefined || conditions === null) {
		return;
	}
	if (!Array.isArray(conditions)) {
		addError(context, 'conditions', 'conditions must be an array', 'invalid-conditions');
		return;
	}

	const conditionIdPaths = new Map<string, string>();
	conditions.forEach((condition, conditionIndex) => {
		const base = `conditions[${conditionIndex}]`;
		if (!isRecord(condition)) {
			addError(context, base, 'Each condition must be an object', 'invalid-condition');
			return;
		}

		if (!isNonEmptyString(condition.id)) {
			addError(context, `${base}.id`, 'Condition id is required', 'missing-condition-id');
		} else {
			const existing = conditionIdPaths.get(condition.id);
			if (existing) {
				addError(
					context,
					`${base}.id`,
					`Duplicate condition id "${condition.id}"`,
					'duplicate-condition-id'
				);
			} else {
				conditionIdPaths.set(condition.id, `${base}.id`);
			}
		}

		if (typeof condition.priority !== 'number' || !Number.isFinite(condition.priority)) {
			addError(
				context,
				`${base}.priority`,
				'Condition priority must be a finite number',
				'invalid-condition-priority'
			);
		}

		if (!conditionMatchOnValues.includes(condition.matchOn as ConditionMatchOn)) {
			addError(
				context,
				`${base}.matchOn`,
				'Condition matchOn must be ConditionMatchOn.Any (0) or ConditionMatchOn.All (1)',
				'invalid-condition-match-on'
			);
		}

		if (!Array.isArray(condition.terms)) {
			addError(context, `${base}.terms`, 'terms must be an array', 'invalid-condition-terms');
		} else {
			validateTerms(condition.terms, `${base}.terms`, context);
		}

		if (!Array.isArray(condition.actions)) {
			addError(
				context,
				`${base}.actions`,
				'actions must be an array',
				'invalid-condition-actions'
			);
		} else {
			validateActions(condition.actions, `${base}.actions`, context);
		}
	});
}

function validateTerms(terms: unknown[], path: string, context: ValidationContext): void {
	const termIdPaths = new Map<string, string>();
	terms.forEach((term, index) => {
		const termPath = `${path}[${index}]`;
		if (!isRecord(term)) {
			addError(context, termPath, 'Each term must be an object', 'invalid-term');
			return;
		}

		if (!isNonEmptyString(term.id)) {
			addError(context, `${termPath}.id`, 'Term id is required', 'missing-term-id');
		} else {
			const existing = termIdPaths.get(term.id);
			if (existing) {
				addError(
					context,
					`${termPath}.id`,
					`Duplicate term id "${term.id}"`,
					'duplicate-term-id'
				);
			} else {
				termIdPaths.set(term.id, `${termPath}.id`);
			}
		}

		let referencedField: FieldReference | undefined;
		if (!isNonEmptyString(term.fieldName)) {
			addError(
				context,
				`${termPath}.fieldName`,
				'Term fieldName is required',
				'missing-term-field'
			);
		} else {
			referencedField = context.fieldsByName.get(term.fieldName);
			if (!referencedField) {
				addError(
					context,
					`${termPath}.fieldName`,
					`Field "${term.fieldName}" does not exist`,
					'unknown-field'
				);
			} else if (
				!validConditionComponents.includes(
					referencedField.field.componentName as (typeof validConditionComponents)[number]
				)
			) {
				addError(
					context,
					`${termPath}.fieldName`,
					`Component "${referencedField.field.componentName}" cannot be used in conditions`,
					'invalid-condition-field'
				);
			}
		}

		const operator = term.termOperator;
		const validOperator = termOperators.includes(operator as TermOperator);
		if (!validOperator) {
			addError(
				context,
				`${termPath}.termOperator`,
				`Invalid term operator "${String(operator)}"`,
				'invalid-term-operator'
			);
		} else if (
			referencedField &&
			validConditionComponents.includes(
				referencedField.field.componentName as (typeof validConditionComponents)[number]
			)
		) {
			const allowed = GetOperatorsForComponent(referencedField.field.componentName);
			if (!allowed.includes(operator as TermOperator)) {
				addError(
					context,
					`${termPath}.termOperator`,
					`Operator "${termToFriendlyNames[operator as TermOperator]}" is not supported by component "${referencedField.field.componentName}"`,
					'unsupported-term-operator'
				);
			}
		}

		const valueType = term.valueType;
		if (valueType !== undefined && !targetOptions.includes(valueType as TargetOption)) {
			addError(
				context,
				`${termPath}.valueType`,
				`Invalid target option "${String(valueType)}"`,
				'invalid-target-option'
			);
		}

		const isValueOperator =
			validOperator &&
			operator !== TermOperator.IsFilled &&
			operator !== TermOperator.IsEmpty;
		if (!isValueOperator) {
			return;
		}

		if (valueType === TargetOption.OtherField) {
			if (!isNonEmptyString(term.targetFieldName)) {
				addError(
					context,
					`${termPath}.targetFieldName`,
					'Other field name is required',
					'missing-target-field'
				);
			} else if (!context.fieldsByName.has(term.targetFieldName)) {
				addError(
					context,
					`${termPath}.targetFieldName`,
					`Field "${term.targetFieldName}" does not exist`,
					'unknown-target-field'
				);
			}
			return;
		}

		if (term.value === undefined || term.value === null) {
			addError(
				context,
				`${termPath}.value`,
				'Term value is required',
				'missing-term-value'
			);
			return;
		}

		if (valueType === TargetOption.PreDefinedValue && referencedField) {
			const choices = referencedField.field.choiceConfiguration?.choices;
			if (Array.isArray(choices) && choices.length) {
				const values = new Set(choices.map((choice) => String(choice?.value)));
				if (!values.has(String(term.value))) {
					addError(
						context,
						`${termPath}.value`,
						`Value "${String(term.value)}" is not a choice of field "${term.fieldName}"`,
						'invalid-term-value'
					);
				}
			}
		}
	});
}

function validateActionTargets(
	action: ConditionAction,
	actionPath: string,
	actionOption: ConditionActionOption,
	context: ValidationContext
): void {
	const objectNames = action.objectNames;
	if (objectNames !== undefined) {
		if (!Array.isArray(objectNames)) {
			addError(
				context,
				`${actionPath}.objectNames`,
				'objectNames must be an array',
				'invalid-action-targets'
			);
		} else {
			objectNames.forEach((objectName, index) => {
				if (!isNonEmptyString(objectName)) {
					addError(
						context,
						`${actionPath}.objectNames[${index}]`,
						'Action target must be a non-empty field name',
						'invalid-action-target'
					);
				}
			});
		}
	}

	const ensureObjectNames = (description: string): string[] | undefined => {
		if (!Array.isArray(objectNames) || objectNames.length === 0) {
			addError(
				context,
				`${actionPath}.objectNames`,
				`Action "${description}" requires at least one target`,
				'missing-action-target'
			);
			return undefined;
		}
		return objectNames;
	};

	if (fieldTargetActions.includes(actionOption)) {
		const targets = ensureObjectNames(getConditionActionLabel(actionOption));
		if (!targets) {
			return;
		}
		targets.forEach((target, index) => {
			if (isNonEmptyString(target) && !context.fieldsByName.has(target)) {
				addError(
					context,
					`${actionPath}.objectNames[${index}]`,
					`Field "${target}" does not exist`,
					'unknown-action-target'
				);
			}
		});
		return;
	}

	if (tabTargetActions.includes(actionOption)) {
		const targets = ensureObjectNames(getConditionActionLabel(actionOption));
		if (!targets) {
			return;
		}
		targets.forEach((target, index) => {
			if (isNonEmptyString(target) && !context.tabLabels.has(target)) {
				addError(
					context,
					`${actionPath}.objectNames[${index}]`,
					`Tab "${target}" does not exist`,
					'unknown-action-tab'
				);
			}
		});
		return;
	}

	if (actionOption === ConditionActionOption.Copy) {
		const targets = ensureObjectNames(getConditionActionLabel(actionOption));
		if (targets) {
			targets.forEach((target, index) => {
				if (isNonEmptyString(target) && !context.fieldsByName.has(target)) {
					addError(
						context,
						`${actionPath}.objectNames[${index}]`,
						`Field "${target}" does not exist`,
						'unknown-action-target'
					);
				}
			});
		}
		validateTargetObjectName(action, actionPath, 'Copy', context);
		return;
	}

	if (actionOption === ConditionActionOption.Calculation) {
		if (!isNonEmptyString(action.equation)) {
			addError(
				context,
				`${actionPath}.equation`,
				'Calculation equation is required',
				'missing-action-equation'
			);
		}
		if (
			action.decimalPlaces !== undefined &&
			(typeof action.decimalPlaces !== 'number' ||
				!Number.isInteger(action.decimalPlaces) ||
				action.decimalPlaces < 0)
		) {
			addError(
				context,
				`${actionPath}.decimalPlaces`,
				'Calculation decimalPlaces must be a non-negative integer',
				'invalid-decimal-places'
			);
		}
		validateTargetObjectName(action, actionPath, 'Calculation', context);
		return;
	}

	if (actionOption === ConditionActionOption.CustomFunction) {
		if (!isNonEmptyString(action.callbackName)) {
			addError(
				context,
				`${actionPath}.callbackName`,
				'Custom Function callbackName is required',
				'missing-callback-name'
			);
		}
		return;
	}

	if (actionOption === ConditionActionOption.Redirect || actionOption === ConditionActionOption.Webhook) {
		if (!isNonEmptyString(action.url)) {
			addError(
				context,
				`${actionPath}.url`,
				`${getConditionActionLabel(actionOption)} url is required`,
				'missing-action-url'
			);
		}
		return;
	}

	if (
		actionOption === ConditionActionOption.ShowMessage ||
		actionOption === ConditionActionOption.ShowResult
	) {
		validateActionMessage(action, actionPath, actionOption, context);
	}
}

function validateTargetObjectName(
	action: ConditionAction,
	actionPath: string,
	label: string,
	context: ValidationContext
): void {
	if (!isNonEmptyString(action.targetObjectName)) {
		addError(
			context,
			`${actionPath}.targetObjectName`,
			`${label} targetObjectName is required`,
			'missing-action-target'
		);
	} else if (!context.fieldsByName.has(action.targetObjectName)) {
		addError(
			context,
			`${actionPath}.targetObjectName`,
			`Field "${action.targetObjectName}" does not exist`,
			'unknown-action-target'
		);
	}
}

function validateActionMessage(
	action: ConditionAction,
	actionPath: string,
	actionOption: ConditionActionOption,
	context: ValidationContext
): void {
	const message = action.message;
	if (!isRecord(message)) {
		addError(
			context,
			`${actionPath}.message`,
			`${getConditionActionLabel(actionOption)} message is required`,
			'missing-action-message'
		);
		return;
	}

	const text = message.text;
	if (typeof text !== 'string' || !text.trim()) {
		if (
			actionOption !== ConditionActionOption.ShowResult ||
			!isNonEmptyString(message.title)
		) {
			addError(
				context,
				`${actionPath}.message.text`,
				`${getConditionActionLabel(actionOption)} message text is required`,
				'missing-message-text'
			);
		}
	}

	if (
		message.type !== undefined &&
		!['success', 'info', 'error', 'warning'].includes(message.type)
	) {
		addError(
			context,
			`${actionPath}.message.type`,
			'Message type must be success, info, error, or warning',
			'invalid-message-type'
		);
	}

	if (
		message.duration !== undefined &&
		(typeof message.duration !== 'number' ||
			!Number.isFinite(message.duration) ||
			message.duration < 0)
	) {
		addError(
			context,
			`${actionPath}.message.duration`,
			'Message duration must be zero or greater',
			'invalid-message-duration'
		);
	}
}

function validateActions(actions: unknown[], path: string, context: ValidationContext): void {
	const actionIdPaths = new Map<string, string>();
	actions.forEach((action, index) => {
		const actionPath = `${path}[${index}]`;
		if (!isRecord(action)) {
			addError(context, actionPath, 'Each action must be an object', 'invalid-action');
			return;
		}

		if (!isNonEmptyString(action.id)) {
			addError(context, `${actionPath}.id`, 'Action id is required', 'missing-action-id');
		} else {
			const existing = actionIdPaths.get(action.id);
			if (existing) {
				addError(
					context,
					`${actionPath}.id`,
					`Duplicate action id "${action.id}"`,
					'duplicate-action-id'
				);
			} else {
				actionIdPaths.set(action.id, `${actionPath}.id`);
			}
		}

		const actionOption = Number(action.action);
		if (!actionOptions.includes(actionOption)) {
			addError(
				context,
				`${actionPath}.action`,
				`Invalid condition action "${String(action.action)}"`,
				'invalid-action'
			);
			return;
		}

		if (
			isConditionActionDisabled(
				actionOption as ConditionActionOption,
				context.options.disabledConditionActions
			)
		) {
			addError(
				context,
				`${actionPath}.action`,
				`Action "${getConditionActionLabel(actionOption as ConditionActionOption)}" is disabled`,
				'disabled-condition-action'
			);
		}

		if (actionOption === ConditionActionOption.None) {
			return;
		}

		validateActionTargets(
			action as ConditionAction,
			actionPath,
			actionOption as ConditionActionOption,
			context
		);
	});
}
