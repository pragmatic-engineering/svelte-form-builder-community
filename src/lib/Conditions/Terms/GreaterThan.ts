import { Term } from '#lib/Conditions/Terms/Term';

export class GreaterThan extends Term {
	TermIsMet(): boolean {
		const currentValue = this.bundle.currentValue;
		const targetValue = this.GetTargetValue();

		if (
			currentValue === undefined ||
			currentValue === null ||
			currentValue === '' ||
			targetValue === undefined ||
			targetValue === null ||
			targetValue === ''
		) {
			return false;
		}

		const targetNumber = Number(targetValue);
		const currNumber = Number(currentValue);

		if (Number.isNaN(targetNumber) || Number.isNaN(currNumber)) {
			return false;
		}

		return currNumber > targetNumber;
	}
}
