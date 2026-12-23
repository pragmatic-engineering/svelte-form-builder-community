import { Action } from '#lib/Conditions/Actions/Action';
import { RenderManager } from '#lib/lib/RenderManager';
import { opts } from '#lib/Utils/store';
import type { ConditionActionOption } from '#lib/Utils/types';
import { get } from 'svelte/store';

export class Webhook extends Action {
	async Evaluate(): Promise<void> {
		const action = this.bundle.action;
		if (!action?.url) {
			return;
		}

		const handler = get(opts).conditionActionHandlers?.webhook;
		if (handler) {
			try {
				await handler({ action, field: this.bundle.field, phase: 'evaluate' });
			} catch (error) {
				console.error(error);
			}
			return;
		}

		let data: unknown = [];
		try {
			data = JSON.parse(await RenderManager.serialize());
		} catch {
			// Keep the payload valid even when serialization fails.
		}

		const field = this.bundle.field;
		const payload = {
			event: 'svelte-form-builder:condition-action',
			action: {
				id: action.id,
				action: action.action as ConditionActionOption
			},
			field: field
				? {
						id: field.htmlAttributes?.id,
						name: field.htmlAttributes?.name,
						componentName: field.componentName,
						value: field.htmlAttributes?.value
					}
				: undefined,
			data
		};

		try {
			await fetch(action.url, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
		} catch (error) {
			console.error(error);
		}
	}

	Undo(): void {
		// Webhooks run only when the condition becomes active.
	}
}
