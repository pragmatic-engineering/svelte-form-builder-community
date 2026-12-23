<script lang="ts">
	import {
		Custom_Functions,
		dropdownFunctions,
		GetAllAcceptableMappings,
		Math_Constants,
		Math_Descriptions
	} from '#lib/Conditions/Actions/Calculation/CalculationUtils';
	import FieldSelector from '#lib/Conditions/UI/Common/FieldSelector.svelte';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import type { GroupItem, GroupItemField } from '#lib/Utils/types';
	import Svelecte from 'svelecte';

	let targetFieldName: any;
	export let equation: string = '';
	export let decimalPlaces: number | undefined = undefined;

	let mathOperator: any;
	let mathOperators: GroupItem[] = [
		{
			text: '+',
			value: '+'
		},
		{
			text: '-',
			value: '-'
		},
		{
			text: '*',
			value: '*'
		},
		{
			text: '/',
			value: '/'
		}
	];

	let selectedFunction: any;
	let functionOptions: GroupItemField[] = [];

	fillFunctionOptions();

	function fillFunctionOptions() {
		let builtInFunctions: GroupItemField = { groupHeader: 'Built-In Functions', items: [] };
		fillFunctionItems(dropdownFunctions, builtInFunctions);
		functionOptions.push(builtInFunctions);

		let mathConstants: GroupItemField = { groupHeader: 'Math Constants', items: [] };
		fillFunctionItems(Math_Constants, mathConstants);
		functionOptions.push(mathConstants);

		let customFunctions: GroupItemField = { groupHeader: 'Custom Functions', items: [] };
		fillFunctionItems(Custom_Functions, customFunctions);
		functionOptions.push(customFunctions);
	}

	function fillFunctionItems(mapping: { [id: string]: string }, groupItem: GroupItemField) {
		for (const key in mapping) {
			groupItem.items.push({
				text: `${key} - ${(Math_Descriptions as Record<string, string>)[key]}`,
				value: key
			});
		}
	}

	let toggleOptions: boolean;
</script>

<p />
<div>
	<div class="configuration">
		<b>FIELD</b>
		<b>&#xb1;</b>
		<b>&#x192;</b>

		<FieldSelector
			bind:selectedValues={targetFieldName}
			multiple={false}
			label={''}
			placeholder={`Wrap with { } to treat field as number or ]{ }[ to treat as text `}
			onChange={() => {
				let defaultAsText = true;
				const selectedFieldInfo = DefinitionManager.getFieldInfo({ name: targetFieldName });
				if (selectedFieldInfo) {
					if (selectedFieldInfo.field.componentName == 'Number') {
						defaultAsText = false;
					}
				}

				let newText = `{${targetFieldName}}`;
				if (defaultAsText) {
					newText = `]${newText}[`;
				}

				if (equation.endsWith('()')) {
					equation = equation.substring(0, equation.length - 2);
					equation = `${equation} (${newText})`;
				} else {
					equation = `${equation} ${newText}`;
				}

				//Reset dropdown
				targetFieldName = '';
			}}
		/>

		<Svelecte
			options={mathOperators}
			bind:value={mathOperator}
			labelField="text"
			valueField="value"
			placeholder="Operator"
			onChange={() => {
				equation = `${equation} ${mathOperator}`;

				//Reset dropdown
				mathOperator = '';
			}}
		/>

		<Svelecte
			options={functionOptions}
			groupLabelField="groupHeader"
			groupItemsField="items"
			bind:value={selectedFunction}
			labelField="text"
			valueField="value"
			placeholder="Function"
			onChange={() => {
				equation = `${equation} ${selectedFunction}()`;

				//Reset dropdown
				selectedFunction = '';
			}}
		/>
	</div>
</div>

<b style="font-size: medium;">Equation</b>
<input
	type="text"
	style="background-color: #eee;border-radius: 5px;"
	bind:value={equation}
	spellcheck="false"
/>

<b style="font-size: medium;">Options</b>
<div>
	<button on:click={() => (toggleOptions = !toggleOptions)}>&#9660;</button>

	{#if toggleOptions}
		<div>
			<label for="decimalPlaces">Decimal Places</label>
			<input type="number" class="input" name="decimalPlaces" bind:value={decimalPlaces} />
		</div>
	{/if}
</div>

<style>
	.configuration {
		display: grid;
		align-items: center;
		grid-template-columns: 4fr 1fr 4fr;
		gap: 10px;
	}
</style>
