import { After } from '#lib/Conditions/Terms/After';
import { Before } from '#lib/Conditions/Terms/Before';
import { Contains } from '#lib/Conditions/Terms/Contains';
import { DoesNotContains } from '#lib/Conditions/Terms/DoesNotContains';
import { EndsWith } from '#lib/Conditions/Terms/EndsWith';
import { Equals } from '#lib/Conditions/Terms/Equals';
import { GreaterThan } from '#lib/Conditions/Terms/GreaterThan';
import { IsEmpty } from '#lib/Conditions/Terms/IsEmpty';
import { IsFilled } from '#lib/Conditions/Terms/IsFilled';
import { LessThan } from '#lib/Conditions/Terms/LessThan';
import { NotEndsWith } from '#lib/Conditions/Terms/NotEndsWith';
import { NotEquals } from '#lib/Conditions/Terms/NotEquals';
import { NotStartsWith } from '#lib/Conditions/Terms/NotStartsWith';
import { StartsWith } from '#lib/Conditions/Terms/StartsWith';
import type { Term } from '#lib/Conditions/Terms/Term';
import type { TermIsMetBundle } from '#lib/Conditions/UI/ConditionUITypes';
import { TermOperator } from '#lib/Utils/types';

export class TermFactory {
	public static GetTerm(bundle: TermIsMetBundle) {
		const TermsMap: { [key in TermOperator]: Term } = {
			[TermOperator.After]: new After(bundle),
			[TermOperator.Before]: new Before(bundle),
			[TermOperator.Contains]: new Contains(bundle),
			[TermOperator.DoesNotContain]: new DoesNotContains(bundle),
			[TermOperator.EndsWith]: new EndsWith(bundle),
			[TermOperator.Equals]: new Equals(bundle),
			[TermOperator.GreaterThan]: new GreaterThan(bundle),
			[TermOperator.IsEmpty]: new IsEmpty(bundle),
			[TermOperator.IsFilled]: new IsFilled(bundle),
			[TermOperator.LessThan]: new LessThan(bundle),
			[TermOperator.NotEndsWith]: new NotEndsWith(bundle),
			[TermOperator.NotEquals]: new NotEquals(bundle),
			[TermOperator.NotStartsWith]: new NotStartsWith(bundle),
			[TermOperator.StartsWith]: new StartsWith(bundle)
		};

		return TermsMap[bundle.term.termOperator];
	}
}
