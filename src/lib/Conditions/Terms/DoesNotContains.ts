import { Contains } from '#lib/Conditions/Terms/Contains';
import { Term } from '#lib/Conditions/Terms/Term';

export class DoesNotContains extends Term {
	TermIsMet(): boolean {
		return !new Contains(this.bundle).TermIsMet();
	}
}
