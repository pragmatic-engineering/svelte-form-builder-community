import { Action } from '#lib/Conditions/Actions/Action';
import { conditionResult, opts } from '#lib/Utils/store';
import { get } from 'svelte/store';

export class ShowResult extends Action {
	async Evaluate(): Promise<void> {
		const action = this.bundle.action;
		const handler = get(opts).conditionActionHandlers?.showResult;
		if (handler && action) {
			try {
				await handler({ action, field: this.bundle.field, phase: 'evaluate' });
			} catch (error) {
				console.error(error);
			}
			return;
		}

		const message = action?.message ?? { text: '' };
		conditionResult.set({
			title: message.title,
			text: message.text ?? '',
			type: message.type ?? 'success'
		});
	}

	Undo(): void {
		conditionResult.set(null);
	}
}
