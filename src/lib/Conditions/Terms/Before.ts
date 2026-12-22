import { Term } from '#lib/Conditions/Terms/Term';

export class Before extends Term {
	TermIsMet(): boolean {
		const targetValue = this.GetTargetValue();
		const currentValue = this.bundle.currentValue;

		if (!targetValue || currentValue === undefined || currentValue === null || currentValue === '') {
			return false;
		}

		const targetDate = new Date(targetValue as string);
		const selectedDate = new Date(currentValue as string);

		if (Number.isNaN(targetDate.getTime()) || Number.isNaN(selectedDate.getTime())) {
			return false;
		}

		return selectedDate < targetDate;
	}
}
