import { Action } from '#lib/Conditions/Actions/Action';
import { Hide } from '#lib/Conditions/Actions/Hide';
import { HideTab } from '#lib/Conditions/Actions/HideTab';
import { Show } from '#lib/Conditions/Actions/Show';
import type { ActionEvaluationBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { TabManager } from '#lib/Tabs/TabManager';
import { mainDefinition } from '#lib/Utils/store';
import type { FormDefinition } from '#lib/Utils/types';
import { get } from 'svelte/store';

export class ShowTab extends Action {
	async Evaluate(): Promise<void> {
		const tabEl = TabManager.getTabElement(this.bundle.objectName);
		if (tabEl) {
			//Show the tab
			tabEl.style.display = 'block';

			//Show all fields in the tab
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

						await new Show(bundle).Evaluate();
					}
				}
			}
		}
	}

	Undo(): void {
		new HideTab(this.bundle).Evaluate();
	}
}
