<script lang="ts">
	import ShowMessage from '#lib/Conditions/UI/Actions/ShowMessage.svelte';
	import ResultMessage from '#lib/Conditions/UI/Actions/ResultMessage.svelte';
	import TabSelector from '#lib/Conditions/UI/Actions/TabSelector.svelte';
	import Calculation from '#lib/Conditions/UI/Actions/Calculation.svelte';
	import FieldSelector from '#lib/Conditions/UI/Common/FieldSelector.svelte';
	import DO from '#lib/Conditions/UI/Actions/DO.svelte';
	import { nanoid } from 'nanoid';
	import { ConditionActionOption, type ConditionAction } from '#lib/Utils/types';

	export let action: ConditionAction = {
		id: nanoid(8)
	} as ConditionAction;

	let previousAction: ConditionActionOption | undefined;
	$: if (action.action !== previousAction) {
		previousAction = action.action;
		if (action.action == ConditionActionOption.ShowResult && !action.message) {
			action.message = { text: '', type: 'success' };
		}
	}
</script>

<div>
	<DO bind:selectedDOAction={action.action} />

	{#if action.action == ConditionActionOption.ShowTab || action.action == ConditionActionOption.HideTab || action.action == ConditionActionOption.ActivateTab}
		<TabSelector bind:selectedValues={action.objectNames} multiple={false} />
	{:else if action.action == ConditionActionOption.ShowMessage}
		<ShowMessage bind:message={action.message} />
	{:else if action.action == ConditionActionOption.ShowResult}
		<ResultMessage bind:message={action.message} />
	{:else if action.action == ConditionActionOption.CustomFunction}
		<b>CALLBACK NAME</b>
		<input type="text" bind:value={action.callbackName} placeholder="myHandler" />
	{:else if action.action == ConditionActionOption.Redirect || action.action == ConditionActionOption.Webhook}
		<b>URL</b>
		<input type="text" bind:value={action.url} placeholder="https://example.com" />
	{:else if action.action == ConditionActionOption.FocusField}
		<FieldSelector
			bind:selectedValues={action.objectNames}
			label={'TARGET'}
			multiple={false}
			closeAfterSelect={true}
		/>
	{:else if action.action == ConditionActionOption.Calculation}
		<Calculation bind:equation={action.equation} bind:decimalPlaces={action.decimalPlaces} />

		<FieldSelector
			bind:selectedValues={action.targetObjectName}
			label={'TARGET'}
			multiple={false}
			closeAfterSelect={true}
		/>
	{:else if action.action == ConditionActionOption.Copy}
		<FieldSelector bind:selectedValues={action.objectNames} multiple={false} />
		<FieldSelector
			bind:selectedValues={action.targetObjectName}
			label={'TARGET'}
			multiple={false}
			closeAfterSelect={true}
		/>
	{:else if action.action == ConditionActionOption.Show || action.action == ConditionActionOption.Hide}
		<FieldSelector
			bind:selectedValues={action.objectNames}
			multiple={true}
			closeAfterSelect={true}
			includeDisplayFields={true}
		/>
	{:else if action.action == ConditionActionOption.Require || action.action == ConditionActionOption.UnRequire || action.action == ConditionActionOption.Enable || action.action == ConditionActionOption.Disable}
		<FieldSelector
			bind:selectedValues={action.objectNames}
			multiple={true}
			closeAfterSelect={true}
		/>
	{:else}
		<!-- Show standard field dropdown if not a special kind of Action -->
		<FieldSelector
			bind:selectedValues={action.objectNames}
			multiple={true}
			closeAfterSelect={true}
		/>
	{/if}
</div>

<style>
	div {
		display: grid;
		align-items: center;
		grid-template-columns: 1fr 11fr;
		gap: 10px;
	}
</style>
