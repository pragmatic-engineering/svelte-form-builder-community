import { Term } from '#lib/Conditions/Terms/Term';

export class EndsWith extends Term {
	TermIsMet(): boolean {
		return (
			this.HasUserDataAndTargetValue() &&
			String(this.bundle.currentValue).endsWith(String(this.GetTargetValue()))
		);
	}
}
