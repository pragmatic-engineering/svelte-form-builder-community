import type { ActionEvaluationBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { conditionManager, notifyFieldChanged } from '#lib/Utils/store';
import { get } from 'svelte/store';

export abstract class Action {
	constructor(public bundle: ActionEvaluationBundle) {}

	abstract Evaluate(): Promise<void>;
	abstract Undo(): void;

	public triggerFieldChanged() {
		if (!this.bundle.field) {
			return;
		}

		//Force mounted components to render the updated field
		notifyFieldChanged(this.bundle.field);

		//Force trigger change
		get(conditionManager)?.EvaluateFieldValue?.(undefined, this.bundle.field);
	}
}
