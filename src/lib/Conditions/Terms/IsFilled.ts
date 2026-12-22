import { Term } from '#lib/Conditions/Terms/Term';
import { DefinitionManager } from '#lib/lib/DefinitionManager';

export class IsFilled extends Term {
	TermIsMet(): boolean {
		const component = DefinitionManager.getFieldInstance(this.bundle.field);

		//If component has an isFilled, then that will take precedence
		if (component?.isFilled) {
			return component.isFilled();
		}

		return !this.IsValueEmpty(this.bundle.currentValue);
	}
}
