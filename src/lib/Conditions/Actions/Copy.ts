import { Action } from '#lib/Conditions/Actions/Action';
import { Clear } from '#lib/Conditions/Actions/Clear';
import type { ActionEvaluationBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { RenderManager } from '#lib/lib/RenderManager';
import { allFields, conditionManager } from '#lib/Utils/store';
import type { Field } from '#lib/Utils/types';
import { get } from 'svelte/store';

//Copy the value of a single objectNames: ['sourceName']...into a single targetObjectName: 'targetName'
export class Copy extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}

		//Get the source component data
		const sourceValue = RenderManager.getFieldUserData(this.bundle.field);

		const targetField = get(allFields).find(
			(x) => x.htmlAttributes.name == this.bundle.action?.targetObjectName
		) as Field;
		if (targetField) {
			RenderManager.setFieldUserData(targetField, sourceValue);

			//Force trigger change
			await get(conditionManager)?.EvaluateFieldValue?.(undefined, targetField);
		}
	}

	Undo(): void {
		const targetField = get(allFields).find(
			(x) => x.htmlAttributes.name == this.bundle.action?.targetObjectName
		) as Field;

		if (targetField) {
			const bundle: ActionEvaluationBundle = {
				field: targetField,
				objectName: targetField.htmlAttributes.name as string
			};

			new Clear(bundle).Evaluate();
		}
	}
}
