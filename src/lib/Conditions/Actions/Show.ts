import { Action } from '#lib/Conditions/Actions/Action';
import { Enable } from '#lib/Conditions/Actions/Enable';
import { Hide } from '#lib/Conditions/Actions/Hide';

export class Show extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		this.bundle.field.hidden = false;
		this.triggerFieldChanged();

		//Do this because Hide does a disable
		await new Enable(this.bundle).Evaluate();
	}

	Undo(): void {
		new Hide(this.bundle).Evaluate();
	}
}
