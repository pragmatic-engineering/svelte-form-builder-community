import { Action } from '#lib/Conditions/Actions/Action';
import { Enable } from '#lib/Conditions/Actions/Enable';

export class Disable extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		this.bundle.field.htmlAttributes.disabled = true;
		this.triggerFieldChanged();
	}

	Undo(): void {
		new Enable(this.bundle).Evaluate();
	}
}
