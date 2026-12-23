import { Action } from '#lib/Conditions/Actions/Action';
import { opts } from '#lib/Utils/store';
import { get } from 'svelte/store';

export class CustomFunction extends Action {
	async Evaluate(): Promise<void> {
		await this.callHandler('evaluate');
	}

	Undo(): void {
		void this.callHandler('undo');
	}

	private async callHandler(phase: 'evaluate' | 'undo') {
		const action = this.bundle.action;
		const name = action?.callbackName;
		if (!action || !name) {
			return;
		}

		const handler = get(opts).conditionActionHandlers?.[name];
		if (!handler) {
			return;
		}

		try {
			await handler({ action, field: this.bundle.field, phase });
		} catch (error) {
			console.error(error);
		}
	}
}
