import { Term } from '#lib/Conditions/Terms/Term';

export class StartsWith extends Term {
	TermIsMet(): boolean {
		return (
			this.HasUserDataAndTargetValue() &&
			(this.bundle.currentValue as string).startsWith(this.bundle.term.value as string)
		);
	}
}
