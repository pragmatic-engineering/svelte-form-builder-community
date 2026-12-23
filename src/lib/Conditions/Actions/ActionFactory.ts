import type { Action } from '#lib/Conditions/Actions/Action';
import { ActivateTab } from '#lib/Conditions/Actions/ActivateTab';
import { Calculation } from '#lib/Conditions/Actions/Calculation/Calculation';
import { Clear } from '#lib/Conditions/Actions/Clear';
import { Copy } from '#lib/Conditions/Actions/Copy';
import { CustomFunction } from '#lib/Conditions/Actions/CustomFunction';
import { Disable } from '#lib/Conditions/Actions/Disable';
import { Enable } from '#lib/Conditions/Actions/Enable';
import { FocusField } from '#lib/Conditions/Actions/FocusField';
import { Hide } from '#lib/Conditions/Actions/Hide';
import { HideTab } from '#lib/Conditions/Actions/HideTab';
import { None } from '#lib/Conditions/Actions/None';
import { Redirect } from '#lib/Conditions/Actions/Redirect';
import { Require } from '#lib/Conditions/Actions/Require';
import { Show } from '#lib/Conditions/Actions/Show';
import { ShowMessage } from '#lib/Conditions/Actions/ShowMessage';
import { ShowResult } from '#lib/Conditions/Actions/ShowResult';
import { ShowTab } from '#lib/Conditions/Actions/ShowTab';
import { SkipToField } from '#lib/Conditions/Actions/SkipToField';
import { UnRequire } from '#lib/Conditions/Actions/UnRequire';
import { Webhook } from '#lib/Conditions/Actions/Webhook';
import { isConditionActionDisabled } from '#lib/Conditions/UI/ConditionUITypes';
import type { ActionEvaluationBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { opts } from '#lib/Utils/store';
import { ConditionActionOption } from '#lib/Utils/types';
import { get } from 'svelte/store';

export class ActionFactory {
	public static GetAction(bundle: ActionEvaluationBundle) {
		const ActionsMap: { [key in ConditionActionOption]: Action } = {
			[ConditionActionOption.None]: new None(bundle),
			[ConditionActionOption.Show]: new Show(bundle),
			[ConditionActionOption.Hide]: new Hide(bundle),
			[ConditionActionOption.Require]: new Require(bundle),
			[ConditionActionOption.UnRequire]: new UnRequire(bundle),
			[ConditionActionOption.Enable]: new Enable(bundle),
			[ConditionActionOption.Disable]: new Disable(bundle),
			[ConditionActionOption.ShowTab]: new ShowTab(bundle),
			[ConditionActionOption.HideTab]: new HideTab(bundle),
			[ConditionActionOption.ActivateTab]: new ActivateTab(bundle),
			[ConditionActionOption.SkipToField]: new SkipToField(bundle),
			[ConditionActionOption.ShowMessage]: new ShowMessage(bundle),
			[ConditionActionOption.Clear]: new Clear(bundle),
			[ConditionActionOption.Copy]: new Copy(bundle),
			[ConditionActionOption.Calculation]: new Calculation(bundle),
			[ConditionActionOption.CustomFunction]: new CustomFunction(bundle),
			[ConditionActionOption.Redirect]: new Redirect(bundle),
			[ConditionActionOption.FocusField]: new FocusField(bundle),
			[ConditionActionOption.Webhook]: new Webhook(bundle),
			[ConditionActionOption.ShowResult]: new ShowResult(bundle)
		};

		if (bundle.action) {
			if (isConditionActionDisabled(bundle.action.action, get(opts).disabledConditionActions)) {
				return undefined;
			}

			return ActionsMap[bundle.action.action];
		}
	}
}
