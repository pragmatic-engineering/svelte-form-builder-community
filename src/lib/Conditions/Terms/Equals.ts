import { Term } from '#lib/Conditions/Terms/Term';

export class Equals extends Term {
	TermIsMet(): boolean {
		let termMet = this.bundle.currentValue == this.bundle.term.value;

		//Handle things with multiple values like checkbox, select
		if (Array.isArray(this.bundle.currentValue)) {
			termMet = this.bundle.currentValue.includes(this.bundle.term.value as string);
		}
		return termMet;
	}
}
