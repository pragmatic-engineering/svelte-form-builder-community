import {
	ConditionActionOption,
	ConditionMatchOn,
	TargetOption,
	TermOperator,
	type ConditionActionName,
	type ConditionMatchOnName,
	type TargetOptionName,
	type TermOperatorName
} from '#lib/Utils/types';

export const conditionActionNames: Readonly<
	Record<ConditionActionOption, ConditionActionName>
> = Object.freeze({
	[ConditionActionOption.None]: 'None',
	[ConditionActionOption.Show]: 'Show',
	[ConditionActionOption.Hide]: 'Hide',
	[ConditionActionOption.Require]: 'Require',
	[ConditionActionOption.UnRequire]: 'UnRequire',
	[ConditionActionOption.Enable]: 'Enable',
	[ConditionActionOption.Disable]: 'Disable',
	[ConditionActionOption.ShowTab]: 'ShowTab',
	[ConditionActionOption.HideTab]: 'HideTab',
	[ConditionActionOption.ActivateTab]: 'ActivateTab',
	[ConditionActionOption.SkipToField]: 'SkipToField',
	[ConditionActionOption.ShowMessage]: 'ShowMessage',
	[ConditionActionOption.Clear]: 'Clear',
	[ConditionActionOption.Copy]: 'Copy',
	[ConditionActionOption.Calculation]: 'Calculation',
	[ConditionActionOption.CustomFunction]: 'CustomFunction',
	[ConditionActionOption.Redirect]: 'Redirect',
	[ConditionActionOption.FocusField]: 'FocusField',
	[ConditionActionOption.Webhook]: 'Webhook',
	[ConditionActionOption.ShowResult]: 'ShowResult'
});

export const conditionMatchOnNames: Readonly<
	Record<ConditionMatchOn, ConditionMatchOnName>
> = Object.freeze({
	[ConditionMatchOn.Any]: 'Any',
	[ConditionMatchOn.All]: 'All'
});

export const termOperatorNames: Readonly<Record<TermOperator, TermOperatorName>> = Object.freeze({
	[TermOperator.Equals]: 'Equals',
	[TermOperator.NotEquals]: 'NotEquals',
	[TermOperator.StartsWith]: 'StartsWith',
	[TermOperator.NotStartsWith]: 'NotStartsWith',
	[TermOperator.EndsWith]: 'EndsWith',
	[TermOperator.NotEndsWith]: 'NotEndsWith',
	[TermOperator.GreaterThan]: 'GreaterThan',
	[TermOperator.LessThan]: 'LessThan',
	[TermOperator.Before]: 'Before',
	[TermOperator.After]: 'After',
	[TermOperator.IsFilled]: 'IsFilled',
	[TermOperator.IsEmpty]: 'IsEmpty',
	[TermOperator.DoesNotContain]: 'DoesNotContain',
	[TermOperator.Contains]: 'Contains'
});

export const targetOptionNames: Readonly<Record<TargetOption, TargetOptionName>> = Object.freeze({
	[TargetOption.Value]: 'Value',
	[TargetOption.PreDefinedValue]: 'PreDefinedValue',
	[TargetOption.OtherField]: 'OtherField'
});

function enumValueFromName<T extends number>(
	names: Readonly<Record<T, string>>,
	name: string
): T | undefined {
	for (const [key, value] of Object.entries(names)) {
		if (value === name) {
			return Number(key) as T;
		}
	}

	return undefined;
}

export function conditionActionToName(value: ConditionActionOption): ConditionActionName {
	return conditionActionNames[value];
}

export function conditionActionFromName(name: string): ConditionActionOption | undefined {
	return enumValueFromName(conditionActionNames, name);
}

export function conditionMatchOnToName(value: ConditionMatchOn): ConditionMatchOnName {
	return conditionMatchOnNames[value];
}

export function conditionMatchOnFromName(name: string): ConditionMatchOn | undefined {
	return enumValueFromName(conditionMatchOnNames, name);
}

export function termOperatorToName(value: TermOperator): TermOperatorName {
	return termOperatorNames[value];
}

export function termOperatorFromName(name: string): TermOperator | undefined {
	return enumValueFromName(termOperatorNames, name);
}

export function targetOptionToName(value: TargetOption): TargetOptionName {
	return targetOptionNames[value];
}

export function targetOptionFromName(name: string): TargetOption | undefined {
	return enumValueFromName(targetOptionNames, name);
}
