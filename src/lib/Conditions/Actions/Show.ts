import { Action } from '#lib/Conditions/Actions/Action';
import { Enable } from '#lib/Conditions/Actions/Enable';
import { Hide } from '#lib/Conditions/Actions/Hide';
import { validConditionComponents } from '#lib/Conditions/UI/ConditionUITypes';

export class Show extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		const isInputField = validConditionComponents.includes(
			this.bundle.field.componentName as (typeof validConditionComponents)[number]
		);
		this.bundle.field.hidden = false;
		this.triggerFieldChanged();

		if (isInputField) {
			//Do this because Hide does a disable
			await new Enable(this.bundle).Evaluate();
		}
	}

	Undo(): void {
		new Hide(this.bundle).Evaluate();
	}
}
