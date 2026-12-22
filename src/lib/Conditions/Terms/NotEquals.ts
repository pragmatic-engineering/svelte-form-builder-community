import { Equals } from '#lib/Conditions/Terms/Equals';
import { Term } from '#lib/Conditions/Terms/Term';

export class NotEquals extends Term {
	TermIsMet(): boolean {
		return !new Equals(this.bundle).TermIsMet();
	}
}
