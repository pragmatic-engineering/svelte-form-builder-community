import { Action } from '#lib/Conditions/Actions/Action';
import { Disable } from '#lib/Conditions/Actions/Disable';
import { Show } from '#lib/Conditions/Actions/Show';

export class Hide extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		this.bundle.field.hidden = true;
		this.bundle.field.htmlAttributes.value = null; //clear any previous values out. (May need to be custom function per component)
		this.triggerFieldChanged();

		//Disable the field to prevent posting with the form and show required errors
		await new Disable(this.bundle).Evaluate();
	}

	Undo(): void {
		new Show(this.bundle).Evaluate();
	}
}
