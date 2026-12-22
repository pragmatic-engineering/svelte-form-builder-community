import { Action } from '#lib/Conditions/Actions/Action';
import { toast } from '#lib/toast';

export class ShowMessage extends Action {
	async Evaluate(): Promise<void> {
		if (this.bundle.action?.message?.text) {
			toast.push(this.bundle.action.message.text, {
				type: this.bundle.action.message.type ?? 'info',
				duration: this.bundle.action.message.duration
			});
		}
	}

	Undo(): void {
		//Undo not applicable
	}
}
