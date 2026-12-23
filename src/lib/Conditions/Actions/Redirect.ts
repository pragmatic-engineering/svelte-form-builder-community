import { Action } from '#lib/Conditions/Actions/Action';
import { opts } from '#lib/Utils/store';
import { get } from 'svelte/store';

export class Redirect extends Action {
	async Evaluate(): Promise<void> {
		const action = this.bundle.action;
		const url = action?.url;
		if (!action || !url) {
			return;
		}

		const handler = get(opts).conditionActionHandlers?.redirect;
		if (handler) {
			try {
				await handler({ action, field: this.bundle.field, phase: 'evaluate' });
			} catch (error) {
				console.error(error);
			}
			return;
		}

		if (typeof window !== 'undefined') {
			window.location.assign(url);
		}
	}

	Undo(): void {
		// Navigation cannot be undone.
	}
}
