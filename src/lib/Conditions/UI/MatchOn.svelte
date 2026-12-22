<script lang="ts">
	import { opts } from '#lib/Utils/store';
	import { ConditionMatchOn } from '#lib/Utils/types';

	export let matchOn: ConditionMatchOn = ConditionMatchOn.Any;
</script>

<div
	style="padding:0.6%;margin:15px;border-radius:5px;text-align: center"
	style:background={$opts.styling?.propertyPanel?.propertyPanelHeaderBackground}
>
	<p style="margin:0px;">
		IF <select style="display:inline;width:80px" bind:value={matchOn}>
			<option value={ConditionMatchOn.Any}>Any</option>
			<option value={ConditionMatchOn.All}>All</option>
		</select> RULES Are Matched
	</p>
</div>
