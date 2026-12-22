import { Action } from '#lib/Conditions/Actions/Action';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import { TabManager } from '#lib/Tabs/TabManager';
import { scrollTo } from '#lib/Utils/Utils';

export class SkipToField extends Action {
	async Evaluate(): Promise<void> {
		//If Field is not in the current tab, then activate its Tab first
		const definition = DefinitionManager.getDefinitionByField(this.bundle.field);
		if (definition && definition?.tab != TabManager.getActiveTabDefinition()?.tab) {
			TabManager.activateTab(definition.tab?.tabOrder);
		}

		//Give some time for tab to activate
		setTimeout(() => {
			if (this.bundle.field) {
				scrollTo(this.bundle.field);
			}
		}, 100);
	}

	Undo(): void {
		//Undo not applicable
	}
}
