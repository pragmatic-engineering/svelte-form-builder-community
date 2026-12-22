import { Term } from '#lib/Conditions/Terms/Term';

export class Equals extends Term {
	TermIsMet(): boolean {
		const targetValue = this.GetTargetValue();
		let termMet = this.bundle.currentValue == targetValue;

		//Handle things with multiple values like checkbox, select
		if (Array.isArray(this.bundle.currentValue)) {
			termMet = this.bundle.currentValue.some((value) => value == targetValue);
		}
		return termMet;
	}
}
