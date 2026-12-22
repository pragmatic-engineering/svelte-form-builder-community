import { Action } from '#lib/Conditions/Actions/Action';
import { UnRequire } from '#lib/Conditions/Actions/UnRequire';

export class Require extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		this.bundle.field.htmlAttributes.required = true;
		this.triggerFieldChanged();
	}

	Undo(): void {
		new UnRequire(this.bundle).Evaluate();
	}
}
