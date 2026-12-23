<script lang="ts">
	import type { FieldInfo, TargetOption } from '#lib/Utils/types';
	import Svelecte from 'svelecte';
	export let selectedTarget: TargetOption | undefined;
	export let selectedFieldInfo: FieldInfo;
	export let selectedChoiceValue: any;
</script>

{#if selectedFieldInfo && selectedFieldInfo.field.choiceConfiguration?.choices}
	{#key selectedTarget}
		<b>VALUE</b>
		<Svelecte
			options={selectedFieldInfo.field.choiceConfiguration?.choices}
			bind:value={selectedChoiceValue}
			labelField="label"
			valueField="value"
		/>
	{/key}
{/if}
