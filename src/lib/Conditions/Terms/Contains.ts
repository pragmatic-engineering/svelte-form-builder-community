import { Term } from '#lib/Conditions/Terms/Term';

export class Contains extends Term {
	TermIsMet(): boolean {
		if (!this.HasUserDataAndTargetValue()) {
			return false;
		}

		const targetValue = this.GetTargetValue();

		if (Array.isArray(this.bundle.currentValue)) {
			return this.bundle.currentValue.includes(targetValue as string);
		}

		return String(this.bundle.currentValue).includes(String(targetValue));
	}
}
