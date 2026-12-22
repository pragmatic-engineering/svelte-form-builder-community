import { Term } from '#lib/Conditions/Terms/Term';
import { DefinitionManager } from '#lib/lib/DefinitionManager';

export class IsFilled extends Term {
	TermIsMet(): boolean {
		let termMet = false;

		const component = DefinitionManager.getFieldInstance(this.bundle.field);

		//If component has an isEmpty, then that will take precedence
		if (component?.isFilled) {
			return component.isFilled();
		}

		if (this.bundle.field.htmlAttributes.value) {
			termMet = true;
		}

		if (this.bundle.currentValue && Array.isArray(this.bundle.currentValue)) {
			termMet = (this.bundle.currentValue as string[]).length > 0;
		}

		return termMet;
	}
}
