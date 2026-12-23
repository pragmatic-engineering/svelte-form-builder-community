<script lang="ts">
	import Svelecte from 'svelecte';
	import { getAvailableConditionActions } from '#lib/Conditions/UI/ConditionUITypes';
	import { opts } from '#lib/Utils/store';

	export let selectedDOAction: any;

	// doActions.text contains SVG markup for the overview; Svelecte renders text as plain text.
	$: actionOptions = getAvailableConditionActions($opts.disabledConditionActions).map(
		(action) => ({
			...action,
			text: action.text.replace(/<svg[\s\S]*?<\/svg>/g, '').trim()
		})
	);
</script>

<b>DO</b>
<Svelecte
	options={actionOptions}
	bind:value={selectedDOAction}
	labelField="text"
	valueField="value"
/>
