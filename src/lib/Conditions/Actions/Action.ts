import { DefinitionManager } from '#lib/lib/DefinitionManager';
import type { ActionEvaluationBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { conditionManager } from '#lib/Utils/store';
import type { SvelteFBComponent } from '#lib/Utils/types';
import { get } from 'svelte/store';

export abstract class Action {
	constructor(public bundle: ActionEvaluationBundle) {}

	abstract Evaluate(): Promise<void>;
	abstract Undo(): void;

	public triggerFieldChanged(preDeterminedComponent?: SvelteFBComponent) {
		if (!this.bundle.field) {
			return;
		}

		//Find component instance (if one not passed in)
		const component =
			preDeterminedComponent ?? DefinitionManager.getFieldInstance(this.bundle.field);

		//Update Field data when the component is mounted
		if (component && typeof component.$set === 'function') {
			component.$set({ field: this.bundle.field });
		}

		//Force trigger change
		get(conditionManager)?.EvaluateFieldValue?.(undefined, this.bundle.field);

		// const blurEvent = new Event(eventName);

		// const element = document.getElementById(field?.htmlAttributes.id as string);
		// if (element) {
		// 	element.dispatchEvent(blurEvent);
		// }
	}
}
