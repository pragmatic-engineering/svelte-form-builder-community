import { Action } from '#lib/Conditions/Actions/Action';

export class None extends Action {
	async Evaluate(): Promise<void> {
		//dummy
	}

	Undo(): void {
		//dummy
	}
}
