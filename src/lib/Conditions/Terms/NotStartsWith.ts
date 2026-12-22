import { StartsWith } from '#lib/Conditions/Terms/StartsWith';
import { Term } from '#lib/Conditions/Terms/Term';

export class NotStartsWith extends Term {
	TermIsMet(): boolean {
		return !new StartsWith(this.bundle).TermIsMet();
	}
}
