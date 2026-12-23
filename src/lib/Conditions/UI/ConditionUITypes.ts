import {
	ConditionActionOption,
	TargetOption,
	TermOperator,
	type ConditionActionName
} from '#lib/Utils/types';
import { conditionActionFromName } from '#lib/Conditions/ConditionEnums';

import type {
	ConditionAction,
	ConditionTerm,
	Field,
	FormComponentsType,
	PartialFormComponents
} from '#lib/Utils/types';

export interface TermIsMetBundle {
	//targetValue: string | number | string[] | undefined;
	currentValue: string | number | string[] | undefined;
	// operator?: TermOperator;

	term: ConditionTerm;
	field: Field;
}

export interface ActionEvaluationBundle {
	field: Field;
	objectName: string;
	action?: ConditionAction;
}

export const actionsToSkipOnInitialLoad = [
	ConditionActionOption.Copy,
	ConditionActionOption.Clear,
	ConditionActionOption.ShowMessage,
	ConditionActionOption.Calculation,
	ConditionActionOption.CustomFunction,
	ConditionActionOption.Redirect,
	ConditionActionOption.FocusField,
	ConditionActionOption.Webhook,
	ConditionActionOption.ShowResult
];
export const nonFieldApplicableAction = [
	ConditionActionOption.ShowTab,
	ConditionActionOption.HideTab,
	ConditionActionOption.ActivateTab,
	ConditionActionOption.ShowMessage
];

export const actionsToIncompatibleActions: {
	[key in ConditionActionOption]?: ConditionActionOption[];
} = {
	[ConditionActionOption.Show]: [ConditionActionOption.Hide],
	[ConditionActionOption.Hide]: [ConditionActionOption.Show],
	[ConditionActionOption.Enable]: [ConditionActionOption.Disable],
	[ConditionActionOption.Disable]: [ConditionActionOption.Enable],
	[ConditionActionOption.Require]: [ConditionActionOption.UnRequire],
	[ConditionActionOption.UnRequire]: [ConditionActionOption.Require],
	[ConditionActionOption.ShowTab]: [ConditionActionOption.HideTab],
	[ConditionActionOption.HideTab]: [ConditionActionOption.ShowTab]
};
export const validConditionComponents: Readonly<PartialFormComponents> = [
	'Text',
	'RichText',
	'Matrix',
	'Select',
	'Number',
	'Hidden',
	'Text Area',
	'Checkbox Group',
	'Radio Group',
	'Date',
	'Password',
	'Color',
	'File Upload',
	'AutoComplete',
	'Progress',
	'Meter',
	'Range',
	'DateTime',
	'Month',
	'Week',
	'Time',
	'Signature',
	'Table',
	'Stars'
] as const;
export type ValidConditionComponents = typeof validConditionComponents[number];

export const termToFriendlyNames: { [key in TermOperator]: string } = {
	[TermOperator.Equals]: 'Is Equal To',
	[TermOperator.NotEquals]: 'Is Not Equal To',
	[TermOperator.Contains]: 'Contains',
	[TermOperator.DoesNotContain]: 'Does Not Contain',
	[TermOperator.StartsWith]: 'Starts With',
	[TermOperator.NotStartsWith]: 'Does Not Start With',
	[TermOperator.EndsWith]: 'Ends With',
	[TermOperator.NotEndsWith]: 'Does Not End With',
	[TermOperator.IsEmpty]: 'Is Empty',
	[TermOperator.IsFilled]: 'Is Filled',
	[TermOperator.LessThan]: 'Less Than',
	[TermOperator.GreaterThan]: 'Greater Than',
	[TermOperator.After]: 'After',
	[TermOperator.Before]: 'Before'
};

export function GetOperatorsForComponent(componentName: FormComponentsType) {
	if (componentName == 'Text Area' || componentName == 'Text') {
		return [
			TermOperator.Equals,
			TermOperator.NotEquals,
			TermOperator.Contains,
			TermOperator.DoesNotContain,
			TermOperator.StartsWith,
			TermOperator.NotStartsWith,
			TermOperator.EndsWith,
			TermOperator.NotEndsWith,
			TermOperator.IsEmpty,
			TermOperator.IsFilled
		];
	}

	if (
		componentName == 'Select' ||
		componentName == 'Radio Group' ||
		componentName == 'Checkbox Group' ||
		componentName == 'AutoComplete'
	) {
		return [
			TermOperator.Equals,
			TermOperator.NotEquals,
			TermOperator.IsEmpty,
			TermOperator.IsFilled
		];
	}

	if (componentName == 'Number' || componentName == 'Stars') {
		return [
			TermOperator.Equals,
			TermOperator.NotEquals,
			TermOperator.IsEmpty,
			TermOperator.IsFilled,
			TermOperator.LessThan,
			TermOperator.GreaterThan
		];
	}

	if (componentName == 'Date' || componentName == 'DateTime') {
		return [
			TermOperator.Equals,
			TermOperator.NotEquals,
			TermOperator.IsEmpty,
			TermOperator.IsFilled,
			TermOperator.Before,
			TermOperator.After
		];
	}

	if (componentName == 'Hidden') {
		return [
			TermOperator.Equals,
			TermOperator.NotEquals,
			TermOperator.Contains,
			TermOperator.DoesNotContain,
			TermOperator.StartsWith,
			TermOperator.NotStartsWith,
			TermOperator.EndsWith,
			TermOperator.NotEndsWith,
			TermOperator.IsEmpty,
			TermOperator.IsFilled,
			TermOperator.LessThan,
			TermOperator.GreaterThan,
			TermOperator.Before,
			TermOperator.After
		];
	}

	if (
		componentName == 'File Upload' ||
		componentName == 'Table' ||
		componentName == 'Matrix' ||
		componentName == 'RichText' ||
		componentName == 'Signature'
	) {
		return [TermOperator.IsEmpty, TermOperator.IsFilled];
	}

	return [];
}

export const targetFriendlyNames: { [key in TargetOption]: string } = {
	[TargetOption.PreDefinedValue]: 'Pre-Defined Value',
	[TargetOption.Value]: 'Value',
	[TargetOption.OtherField]: 'Other Field'
};
export function GetTargetsForComponent(componentName: FormComponentsType) {
	const targets: TargetOption[] = [];

	if (
		componentName == 'Select' ||
		componentName == 'Radio Group' ||
		componentName == 'Checkbox Group' ||
		componentName == 'AutoComplete'
	) {
		targets.push(TargetOption.PreDefinedValue);
	}

	targets.push(TargetOption.Value);
	targets.push(TargetOption.OtherField);

	return targets;
}

interface ConditionActionOptionAttributes {
	value: ConditionActionOption;
	text: string;
}

export const doActions: ConditionActionOptionAttributes[] = [
	{
		value: ConditionActionOption.None,
		text: ``
	},
	{
		value: ConditionActionOption.Show,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-eye-fill" viewBox="0 0 16 16">
		<path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"/>
		<path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/>
	  </svg> Show`
	},
	{
		value: ConditionActionOption.Hide,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-eye" viewBox="0 0 16 16">
		<path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8zM1.173 8a13.133 13.133 0 0 1 1.66-2.043C4.12 4.668 5.88 3.5 8 3.5c2.12 0 3.879 1.168 5.168 2.457A13.133 13.133 0 0 1 14.828 8c-.058.087-.122.183-.195.288-.335.48-.83 1.12-1.465 1.755C11.879 11.332 10.119 12.5 8 12.5c-2.12 0-3.879-1.168-5.168-2.457A13.134 13.134 0 0 1 1.172 8z"/>
		<path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0z"/>
	  </svg> Hide`
	},
	{
		value: ConditionActionOption.Require,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-asterisk" viewBox="0 0 16 16">
		<path d="M8 0a1 1 0 0 1 1 1v5.268l4.562-2.634a1 1 0 1 1 1 1.732L10 8l4.562 2.634a1 1 0 1 1-1 1.732L9 9.732V15a1 1 0 1 1-2 0V9.732l-4.562 2.634a1 1 0 1 1-1-1.732L6 8 1.438 5.366a1 1 0 0 1 1-1.732L7 6.268V1a1 1 0 0 1 1-1z"/>
	  </svg> Require`
	},
	{
		value: ConditionActionOption.UnRequire,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-asterisk" viewBox="0 0 16 16">
		<path d="M8 0a1 1 0 0 1 1 1v5.268l4.562-2.634a1 1 0 1 1 1 1.732L10 8l4.562 2.634a1 1 0 1 1-1 1.732L9 9.732V15a1 1 0 1 1-2 0V9.732l-4.562 2.634a1 1 0 1 1-1-1.732L6 8 1.438 5.366a1 1 0 0 1 1-1.732L7 6.268V1a1 1 0 0 1 1-1z"/>
	  </svg> UnRequire`
	},
	{
		value: ConditionActionOption.Enable,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-eye-fill" viewBox="0 0 16 16">
		<path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"/>
		<path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/>
	  </svg> Enable`
	},
	{
		value: ConditionActionOption.Disable,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-eye" viewBox="0 0 16 16">
		<path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8zM1.173 8a13.133 13.133 0 0 1 1.66-2.043C4.12 4.668 5.88 3.5 8 3.5c2.12 0 3.879 1.168 5.168 2.457A13.133 13.133 0 0 1 14.828 8c-.058.087-.122.183-.195.288-.335.48-.83 1.12-1.465 1.755C11.879 11.332 10.119 12.5 8 12.5c-2.12 0-3.879-1.168-5.168-2.457A13.134 13.134 0 0 1 1.172 8z"/>
		<path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0z"/>
	  </svg> Disable`
	},
	{
		value: ConditionActionOption.ShowTab,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-folder2" viewBox="0 0 16 16">
		<path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h2.764c.958 0 1.76.56 2.311 1.184C7.985 3.648 8.48 4 9 4h4.5A1.5 1.5 0 0 1 15 5.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 12.5v-9zM2.5 3a.5.5 0 0 0-.5.5V6h12v-.5a.5.5 0 0 0-.5-.5H9c-.964 0-1.71-.629-2.174-1.154C6.374 3.334 5.82 3 5.264 3H2.5zM14 7H2v5.5a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5V7z"/>
	  </svg> Show Tab`
	},
	{
		value: ConditionActionOption.HideTab,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-folder2" viewBox="0 0 16 16">
		<path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h2.764c.958 0 1.76.56 2.311 1.184C7.985 3.648 8.48 4 9 4h4.5A1.5 1.5 0 0 1 15 5.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 12.5v-9zM2.5 3a.5.5 0 0 0-.5.5V6h12v-.5a.5.5 0 0 0-.5-.5H9c-.964 0-1.71-.629-2.174-1.154C6.374 3.334 5.82 3 5.264 3H2.5zM14 7H2v5.5a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5V7z"/>
	  </svg> Hide Tab`
	},
	{
		value: ConditionActionOption.ActivateTab,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-folder2" viewBox="0 0 16 16">
		<path d="M1 3.5A1.5 1.5 0 0 1 2.5 2h2.764c.958 0 1.76.56 2.311 1.184C7.985 3.648 8.48 4 9 4h4.5A1.5 1.5 0 0 1 15 5.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 1 12.5v-9zM2.5 3a.5.5 0 0 0-.5.5V6h12v-.5a.5.5 0 0 0-.5-.5H9c-.964 0-1.71-.629-2.174-1.154C6.374 3.334 5.82 3 5.264 3H2.5zM14 7H2v5.5a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5V7z"/>
	  </svg> Activate Tab`
	},
	{
		value: ConditionActionOption.ShowMessage,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-chat-text" viewBox="0 0 16 16">
		<path d="M2.678 11.894a1 1 0 0 1 .287.801 10.97 10.97 0 0 1-.398 2c1.395-.323 2.247-.697 2.634-.893a1 1 0 0 1 .71-.074A8.06 8.06 0 0 0 8 14c3.996 0 7-2.807 7-6 0-3.192-3.004-6-7-6S1 4.808 1 8c0 1.468.617 2.83 1.678 3.894zm-.493 3.905a21.682 21.682 0 0 1-.713.129c-.2.032-.352-.176-.273-.362a9.68 9.68 0 0 0 .244-.637l.003-.01c.248-.72.45-1.548.524-2.319C.743 11.37 0 9.76 0 8c0-3.866 3.582-7 8-7s8 3.134 8 7-3.582 7-8 7a9.06 9.06 0 0 1-2.347-.306c-.52.263-1.639.742-3.468 1.105z"/>
		<path d="M4 5.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5zM4 8a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7A.5.5 0 0 1 4 8zm0 2.5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 0 1h-4a.5.5 0 0 1-.5-.5z"/>
	  </svg> Show Message`
	},
	{
		value: ConditionActionOption.Calculation,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-calculator" viewBox="0 0 16 16">
		<path d="M12 1a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h8zM4 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2H4z"/>
		<path d="M4 2.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-.5.5h-7a.5.5 0 0 1-.5-.5v-2zm0 4a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm0 3a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm0 3a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm3-6a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm0 3a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm0 3a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm3-6a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm0 3a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-4z"/>
	  </svg> Calculation`
	},
	{
		value: ConditionActionOption.Copy,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-front" viewBox="0 0 16 16">
		<path d="M0 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2H2a2 2 0 0 1-2-2V2zm5 10v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2v5a2 2 0 0 1-2 2H5z"/>
	  </svg> Copy Field Value`
	},
	{
		value: ConditionActionOption.Clear,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-eraser-fill" viewBox="0 0 16 16">
		<path d="M8.086 2.207a2 2 0 0 1 2.828 0l3.879 3.879a2 2 0 0 1 0 2.828l-5.5 5.5A2 2 0 0 1 7.879 15H5.12a2 2 0 0 1-1.414-.586l-2.5-2.5a2 2 0 0 1 0-2.828l6.879-6.879zm.66 11.34L3.453 8.254 1.914 9.793a1 1 0 0 0 0 1.414l2.5 2.5a1 1 0 0 0 .707.293H7.88a1 1 0 0 0 .707-.293l.16-.16z"/>
	  </svg> Clear`
	},
	{
		value: ConditionActionOption.SkipToField,
		text: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-arrow-90deg-right" viewBox="0 0 16 16">
		<path fill-rule="evenodd" d="M14.854 4.854a.5.5 0 0 0 0-.708l-4-4a.5.5 0 0 0-.708.708L13.293 4H3.5A2.5 2.5 0 0 0 1 6.5v8a.5.5 0 0 0 1 0v-8A1.5 1.5 0 0 1 3.5 5h9.793l-3.147 3.146a.5.5 0 0 0 .708.708l4-4z"/>
	  </svg> Skip To Field`
	},
	{
		value: ConditionActionOption.CustomFunction,
		text: `Custom Function`
	},
	{
		value: ConditionActionOption.Redirect,
		text: `Redirect`
	},
	{
		value: ConditionActionOption.FocusField,
		text: `Focus Field`
	},
	{
		value: ConditionActionOption.Webhook,
		text: `Send Webhook`
	},
	{
		value: ConditionActionOption.ShowResult,
		text: `Show Result Screen`
	}
];

export function isConditionActionDisabled(
	action: ConditionActionOption,
	disabledActions?: (ConditionActionOption | ConditionActionName)[]
) {
	const actionValue = Number(action);

	return (disabledActions ?? []).some((item) => {
		if (typeof item === 'number') {
			return Number(item) === actionValue;
		}

		if (typeof item === 'string') {
			const parsed = conditionActionFromName(item);
			return parsed !== undefined && Number(parsed) === actionValue;
		}

		return false;
	});
}

export function getAvailableConditionActions(
	disabledActions?: (ConditionActionOption | ConditionActionName)[]
) {
	return doActions.filter((action) => !isConditionActionDisabled(action.value, disabledActions));
}

export function getDefaultConditionAction(
	disabledActions?: (ConditionActionOption | ConditionActionName)[]
) {
	const available = getAvailableConditionActions(disabledActions).filter(
		(action) => action.value !== ConditionActionOption.None
	);
	return available[0]?.value ?? ConditionActionOption.None;
}

export function getConditionActionLabel(action: ConditionActionOption) {
	return (
		doActions
			.find((item) => Number(item.value) === Number(action))
			?.text.replace(/<svg[\s\S]*?<\/svg>/g, '')
			.trim() ?? `Action ${action}`
	);
}
