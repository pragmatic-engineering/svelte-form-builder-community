import { Term } from '#lib/Conditions/Terms/Term';

export class StartsWith extends Term {
	TermIsMet(): boolean {
		return (
			this.HasUserDataAndTargetValue() &&
			String(this.bundle.currentValue).startsWith(String(this.GetTargetValue()))
		);
	}
}
