import { Action } from '#lib/Conditions/Actions/Action';
import { Enable } from '#lib/Conditions/Actions/Enable';
import { Hide } from '#lib/Conditions/Actions/Hide';
import { ShowTab } from '#lib/Conditions/Actions/ShowTab';
import type { ActionEvaluationBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { TabManager } from '#lib/Tabs/TabManager';
import { mainDefinition } from '#lib/Utils/store';
import type { FormDefinition } from '#lib/Utils/types';
import { get } from 'svelte/store';

export class HideTab extends Action {
	async Evaluate(): Promise<void> {
		const tabEl = TabManager.getTabElement(this.bundle.objectName);
		if (tabEl) {
			//Hide the tab
			tabEl.style.display = 'none';

			//Hide all fields in the tab
			const definition = get(mainDefinition).find(
				(x) => x.tab?.label == this.bundle.objectName
			) as FormDefinition;
			if (definition) {
				for (const row of definition.rows) {
					for (const field of row.fields) {
						const bundle: ActionEvaluationBundle = {
							field: field,
							objectName: field.htmlAttributes.name as string
						};

						await new Hide(bundle).Evaluate();
					}
				}
			}
		}
	}

	Undo(): void {
		new ShowTab(this.bundle).Evaluate();
	}
}
