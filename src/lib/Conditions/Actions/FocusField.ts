import { Action } from '#lib/Conditions/Actions/Action';
import { tick } from 'svelte';

export class FocusField extends Action {
	async Evaluate(): Promise<void> {
		const field = this.bundle.field;
		if (!field) {
			return;
		}

		await tick();
		const id = field.htmlAttributes?.id;
		const element = id
			? (document.getElementById(id) as HTMLElement | null)
			: (document.querySelector(`[name="${field.htmlAttributes?.name}"]`) as HTMLElement | null);
		if (!element) {
			return;
		}

		element.focus?.();
		element.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
	}

	Undo(): void {
		// Focus does not need to be undone.
	}
}
