import { Term } from '#lib/Conditions/Terms/Term';

export class GreaterThan extends Term {
	TermIsMet(): boolean {
		let termMet = false;

		if (this.bundle.term.value) {
			const targetNumber = Number(this.bundle.term.value);
			const currNumber = Number(this.bundle.currentValue);
			termMet = currNumber > targetNumber;
		}

		return termMet;
	}
}
