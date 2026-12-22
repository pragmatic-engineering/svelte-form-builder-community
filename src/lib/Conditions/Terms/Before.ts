import { Term } from '#lib/Conditions/Terms/Term';

export class Before extends Term {
	TermIsMet(): boolean {
		let termMet = false;

		if (this.bundle.term.value) {
			const targetDate = new Date(this.bundle.term.value as string);
			const selectedDate = new Date(this.bundle.currentValue as string);
			termMet = selectedDate < targetDate;
		}

		return termMet;
	}
}
