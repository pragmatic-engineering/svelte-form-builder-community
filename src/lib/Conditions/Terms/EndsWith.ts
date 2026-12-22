import { Term } from '#lib/Conditions/Terms/Term';

export class EndsWith extends Term {
	TermIsMet(): boolean {
		return (
			this.HasUserDataAndTargetValue() &&
			(this.bundle.currentValue as string).endsWith(this.bundle.term.value as string)
		);
	}
}
