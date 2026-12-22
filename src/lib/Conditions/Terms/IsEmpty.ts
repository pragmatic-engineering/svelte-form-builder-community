import { DefinitionManager } from '#lib/lib/DefinitionManager';
import { Term } from '#lib/Conditions/Terms/Term';

export class IsEmpty extends Term {
	TermIsMet(): boolean {
		const component = DefinitionManager.getFieldInstance(this.bundle.field);

		//If component has an isEmpty, then that will take precedence
		if (component?.isEmpty) {
			return component.isEmpty();
		}

		if (Array.isArray(this.bundle.currentValue) && this.bundle.currentValue.length == 0) {
			return true;
		}

		return !this.bundle.currentValue;
	}
}
