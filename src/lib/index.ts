// Re-export your entry components here
import FormBuilder from '#lib/FormBuilder.svelte';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import { convertDataAttributes } from '#lib/Utils/Utils';
import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
import { ThemeMap } from '#lib/Utils/Misc/Theme';
import type { ThemeType } from '#lib/Utils/Misc/Theme';
import {
	FormComponents,
	ConditionActionOption,
	ConditionMatchOn,
	TermOperator,
	TargetOption,
	type ComponentOptions,
	type Condition,
	type CustomDataAttribute,
	type FormComponentsType,
	type FormDefinition,
	type HTMLAttributesKeys,
	type StyleConfig,
	type views,
	type ChoiceElement,
	type onAddChoiceParams,
	type BuilderOptions,
	type Field,
	type FormTab,
	type ValidationResult,
	type ConditionActionHandler,
	type FileUploadHandler,
	type FieldPreset,
	type DefinitionValidationError,
	type DefinitionValidationResult,
	type DefinitionValidationInput,
	type ValidateDefinitionOptions
} from '#lib/Utils/types';
import { evaluateConditions } from '#lib/Conditions/ConditionEvaluator';
import {
	conditionActionNames,
	conditionActionToName,
	conditionActionFromName,
	conditionMatchOnNames,
	conditionMatchOnToName,
	conditionMatchOnFromName,
	termOperatorNames,
	termOperatorToName,
	termOperatorFromName,
	targetOptionNames,
	targetOptionToName,
	targetOptionFromName
} from '#lib/Conditions/ConditionEnums';
import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
import { RenderAPI } from '#lib/lib/API/RenderAPI';
import { validateDefinition } from '#lib/lib/DefinitionValidator';
import {
	reloadFormDefinition,
	type ReloadFormDefinitionInput
} from '#lib/lib/reloadFormDefinition';
import { toast, Toaster } from '#lib/toast';

export {
	FormBuilder,
	GroupSlot,
	ComponentLabel,
	DefinitionManager,
	convertDataAttributes,
	ThemeMap,
	FormComponents,
	ConditionActionOption,
	ConditionMatchOn,
	TermOperator,
	TargetOption,
	conditionActionNames,
	conditionActionToName,
	conditionActionFromName,
	conditionMatchOnNames,
	conditionMatchOnToName,
	conditionMatchOnFromName,
	termOperatorNames,
	termOperatorToName,
	termOperatorFromName,
	targetOptionNames,
	targetOptionToName,
	targetOptionFromName,
	BuilderAPI,
	RenderAPI,
	validateDefinition,
	evaluateConditions,
	reloadFormDefinition,
	toast,
	Toaster
};

// Re-export TypeScript types that consumers would want.
// For some reason you cannot use the same name, so append an _ afterward.
export type FormComponentsType_ = FormComponentsType;
export type BuilderOptions_ = BuilderOptions;
export type ChoiceElement_ = ChoiceElement;
export type Field_ = Field;
export type FormDefinition_ = FormDefinition;
export type FormTab_ = FormTab;
export type views_ = views;
export type onAddChoiceParams_ = onAddChoiceParams;
export type ComponentOptions_ = ComponentOptions;
export type Condition_ = Condition;
export type CustomDataAttribute_ = CustomDataAttribute;
export type HTMLAttributesKeys_ = HTMLAttributesKeys;
export type StyleConfig_ = StyleConfig;
export type ThemeType_ = ThemeType;
export type ValidationResult_ = ValidationResult;
export type ConditionActionHandler_ = ConditionActionHandler;
export type FileUploadHandler_ = FileUploadHandler;
export type FieldPreset_ = FieldPreset;
export type DefinitionValidationError_ = DefinitionValidationError;
export type DefinitionValidationResult_ = DefinitionValidationResult;
export type DefinitionValidationInput_ = DefinitionValidationInput;
export type ValidateDefinitionOptions_ = ValidateDefinitionOptions;
export type ConditionAction_ = import('#lib/Utils/types').ConditionAction;
export type ReloadFormDefinitionInput_ = ReloadFormDefinitionInput;
export type {
	ConditionActionName,
	ConditionMatchOnName,
	TermOperatorName,
	TargetOptionName,
	EvaluateConditionsOptions,
	ConditionEvaluationError,
	ConditionFieldState,
	ConditionEvaluationMessage,
	ConditionEvaluationResult
} from '#lib/Utils/types';
