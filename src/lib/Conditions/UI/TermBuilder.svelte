<script lang="ts">
	import { TargetOption, TermOperator, type ConditionTerm, type FieldInfo } from '#lib/Utils/types';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import FieldSelector from '#lib/Conditions/UI/Common/FieldSelector.svelte';
	import State from '#lib/Conditions/UI/Terms/State.svelte';
	import TargetType from '#lib/Conditions/UI/Terms/TargetType.svelte';
	import ChoicesSelector from '#lib/Conditions/UI/Common/ChoicesSelector.svelte';
	import DisplayContentsWrapper from '#lib/Utils/MiscComponents/DisplayContentsWrapper.svelte';

	export let term: ConditionTerm;

	let selectedFieldInfo: FieldInfo;
	$: {
		if (term.fieldName) {
			selectedFieldInfo = DefinitionManager.getFieldInfo({ name: term.fieldName }) as FieldInfo;
		}
	}

	$: isValueOperator =
		term.termOperator != TermOperator.IsFilled && term.termOperator != TermOperator.IsEmpty;
</script>

<div>
	<!-- IF -->
	<FieldSelector
		bind:selectedValues={term.fieldName}
		multiple={false}
		onChange={() => {
			//Update field if changed
			const fieldInfo = DefinitionManager.getFieldInfo({ name: term.fieldName });
			term.field = fieldInfo?.field;
		}}
	/>

	<!-- STATE -->
	<State
		bind:selectedFieldName={term.fieldName}
		{selectedFieldInfo}
		bind:selectedState={term.termOperator}
	/>

	<!-- TARGET -->
	<DisplayContentsWrapper showIf={isValueOperator}>
		<TargetType
			bind:selectedFieldName={term.fieldName}
			{selectedFieldInfo}
			bind:selectedTarget={term.valueType}
		/>
	</DisplayContentsWrapper>

	<!-- VALUE (Pre-Defined) -->
	{#if term.valueType == TargetOption.PreDefinedValue}
		<ChoicesSelector
			{selectedFieldInfo}
			bind:selectedTarget={term.valueType}
			bind:selectedChoiceValue={term.value}
		/>
	{/if}

	<!-- VALUE (User-Defined) -->
	{#if term.valueType == TargetOption.Value && isValueOperator}
		<b>VALUE</b>
		<input type="text" bind:value={term.value} />
	{/if}

	<!-- VALUE (Other Field) -->
	<DisplayContentsWrapper showIf={term.valueType == TargetOption.OtherField && isValueOperator}>
		<FieldSelector
			bind:selectedValues={term.targetFieldName}
			label={'OTHER FIELD'}
			multiple={false}
		/>
	</DisplayContentsWrapper>
</div>

<style>
	div {
		display: grid;
		align-items: center;
		grid-template-columns: 1fr 11fr;
		gap: 10px;
	}
</style>
