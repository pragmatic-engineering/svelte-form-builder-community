import { get } from 'svelte/store';
import { allFields } from '#lib/Utils/store';
import { TargetOption } from '#lib/Utils/types';
import type { TermIsMetBundle } from '#lib/Conditions/UI/ConditionUITypes';

export abstract class Term {
	constructor(public bundle: TermIsMetBundle) {}

	abstract TermIsMet(): boolean;

	protected GetTargetValue(): unknown {
		const term = this.bundle.term;

		if (term.valueType === TargetOption.OtherField) {
			if (!term.targetFieldName) {
				return undefined;
			}

			return get(allFields).find(
				(field) => field.htmlAttributes?.name === term.targetFieldName
			)?.htmlAttributes?.value;
		}

		return term.value;
	}

	protected IsValueEmpty(value: unknown): boolean {
		if (value === undefined || value === null || value === '' || value === false) {
			return true;
		}

		if (Array.isArray(value)) {
			return value.length === 0;
		}

		return false;
	}

	public HasUserDataAndTargetValue() {
		return (
			!this.IsValueEmpty(this.bundle.currentValue) && !this.IsValueEmpty(this.GetTargetValue())
		);
	}
}
