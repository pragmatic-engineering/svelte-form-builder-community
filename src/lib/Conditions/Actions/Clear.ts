import { Action } from '#lib/Conditions/Actions/Action';
import { DefinitionManager } from '#lib/lib/DefinitionManager';

export class Clear extends Action {
	async Evaluate(): Promise<void> {
		if (!this.bundle.field) {
			return;
		}
		const component = DefinitionManager.getFieldInstance(this.bundle.field);
		const componentName = this.bundle.field.componentName;

		//If component has a customClear, then that will take precedence
		if (component?.customClear) {
			component.customClear();

			if (component.triggerConditionChange) {
				component.triggerConditionChange();
			}

			return;
		}

		if (
			componentName == 'Checkbox Group' ||
			componentName == 'Radio Group' ||
			componentName == 'Select'
		) {
			this.bundle.field.htmlAttributes.value = [];
			this.bundle.field.htmlAttributes.checked = false;
			this.triggerFieldChanged(component);
			return;
		}

		//Assume all else will be Input types, simply set value to blank
		this.bundle.field.htmlAttributes.value = '';
		this.triggerFieldChanged(component);
	}

	Undo(): void {
		//Undo not applicable
	}
}
