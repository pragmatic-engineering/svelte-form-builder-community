import { EndsWith } from '#lib/Conditions/Terms/EndsWith';
import { Term } from '#lib/Conditions/Terms/Term';

export class NotEndsWith extends Term {
	TermIsMet(): boolean {
		return !new EndsWith(this.bundle).TermIsMet();
	}
}
