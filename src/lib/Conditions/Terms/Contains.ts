import { Term } from '#lib/Conditions/Terms/Term';

export class Contains extends Term {
	TermIsMet(): boolean {
		return (
			this.HasUserDataAndTargetValue() &&
			(this.bundle.currentValue as string | string[]).includes(this.bundle.term.value as string)
		);
	}
}
