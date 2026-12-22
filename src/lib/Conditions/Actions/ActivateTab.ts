import { Action } from '#lib/Conditions/Actions/Action';
import { TabManager } from '#lib/Tabs/TabManager';
import { mainDefinition } from '#lib/Utils/store';
import type { FormDefinition } from '#lib/Utils/types';
import { get } from 'svelte/store';

export class ActivateTab extends Action {
	async Evaluate(): Promise<void> {
		const definition = get(mainDefinition).find(
			(x) => x.tab?.label == this.bundle.objectName
		) as FormDefinition;

		if (definition) {
			TabManager.activateTab(definition.tab?.tabOrder);
		}
	}

	Undo(): void {
		//Undo not applicable
	}
}
