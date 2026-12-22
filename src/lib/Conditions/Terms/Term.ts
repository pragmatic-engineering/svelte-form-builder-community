import type { TermIsMetBundle } from '#lib/Conditions/UI/ConditionUITypes';

export abstract class Term {
	constructor(public bundle: TermIsMetBundle) {}

	abstract TermIsMet(): boolean;
	public HasUserDataAndTargetValue() {
		return this.bundle.currentValue != undefined && this.bundle.term.value != undefined;
	}
}
