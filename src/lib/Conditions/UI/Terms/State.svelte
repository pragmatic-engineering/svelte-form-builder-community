<script lang="ts">
	import Svelecte from 'svelecte';
	import type { FieldInfo, GroupItem, TermOperator } from '#lib/Utils/types';
	import {
		GetOperatorsForComponent,
		termToFriendlyNames
	} from '#lib/Conditions/UI/ConditionUITypes';
	import DisplayContentsWrapper from '#lib/Utils/MiscComponents/DisplayContentsWrapper.svelte';

	export let selectedFieldName: string;
	export let selectedFieldInfo: FieldInfo;
	export let selectedState: TermOperator;

	let stateOptions: GroupItem[] = [];

	$: {
		stateOptions = [];

		if (selectedFieldName) {
			const termOperators = GetOperatorsForComponent(selectedFieldInfo.field.componentName);
			for (const operator of termOperators) {
				stateOptions.push({
					value: operator,
					text: termToFriendlyNames[operator]
				});
			}

			// console.log(selectedState);

			// if (selectedState == null && stateOptions.find((x) => x.value == TermOperator.Equals)) {
			// 	selectedState = TermOperator.Equals;
			// } else {
			// }

			//Attempt to auto select the 1st item in the list
			if (selectedState == undefined) {
				selectedState = stateOptions[0].value as TermOperator;
			}
		}
	}
</script>

{#if stateOptions.length > 0}
	<!-- <DisplayContentsWrapper showIf={stateOptions.length > 0}> -->
	<b>STATE</b>
	<Svelecte
		options={stateOptions}
		bind:value={selectedState}
		labelField="text"
		valueField="value"
	/>
	<!-- </DisplayContentsWrapper> -->
{/if}
