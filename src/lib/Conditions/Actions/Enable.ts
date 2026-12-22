import { Action } from '#lib/Conditions/Actions/Action';
import { Disable } from '#lib/Conditions/Actions/Disable';

export class Enable extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		this.bundle.field.htmlAttributes.disabled = false;
		this.triggerFieldChanged();
	}

	Undo(): void {
		new Disable(this.bundle).Evaluate();
	}
}
