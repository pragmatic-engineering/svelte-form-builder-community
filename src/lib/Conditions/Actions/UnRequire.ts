import { Action } from '#lib/Conditions/Actions/Action';
import { Require } from '#lib/Conditions/Actions/Require';

export class UnRequire extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		this.bundle.field.htmlAttributes.required = false;
		this.triggerFieldChanged();
	}

	Undo(): void {
		new Require(this.bundle).Evaluate();
	}
}
