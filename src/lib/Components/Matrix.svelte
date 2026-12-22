<script context="module">
</script>

<script lang="ts">
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import { convertDataAttributes } from '#lib/Utils/Utils';
	import type {
		ValidationError,
		ValidationResult,
		ChoiceElement,
		Field,
		ComponentOptions
	} from '#lib/Utils/types';
	import { onMount } from 'svelte';
	import CheckboxRadioCommon from '#lib/Utils/ComponentUtilities/CheckboxRadioCommon.svelte';
	import { conditionManager } from '#lib/Utils/store';

	export let componentOptions: ComponentOptions;
	export let field: Field;

	let checkboxGroups: Record<string, HTMLInputElement> = {};

	interface GridMaster {
		type: 'spacer' | 'column-header' | 'row-header' | 'radio';
		label?: string;
		value?: string;
		radioName?: string;
		radioID?: string;
		column?: ChoiceElement;
		row?: ChoiceElement;
	}

	let gridMaster: GridMaster[] = [];
	let prefix = `${field.htmlAttributes.name}-`;

	onMount(() => {
		if (!field.htmlAttributes.value) {
			field.htmlAttributes.value = {};
		}

		if (!field.customAttribute) {
			field.customAttribute = {};
		}

		if (!field.choiceConfiguration) {
			field.choiceConfiguration = {};
		}

		//Set default styling if brand new
		if (field.choiceConfiguration && !field.choiceConfiguration?.solidColor) {
			field.choiceConfiguration.solidColor = undefined;
			field.choiceConfiguration.svg = false;
			field.choiceConfiguration.checkIcon = false;
			field.choiceConfiguration.animation = 'smooth';
			field.choiceConfiguration.shape = 'round';
		}
	});

	$: {
		gridMaster = [];

		//Add initial row/column spacer at 0,0
		gridMaster.push({ label: '&nbsp;', type: 'spacer' });

		//Push initial column headers
	if (field.customAttribute?.columns?.choices) {
			for (const choice of field.customAttribute.columns.choices) {
				gridMaster.push({ label: choice.label, value: choice.value, type: 'column-header' });
			}
		}

		let rowIndex = 0;
		if (field.customAttribute?.rows?.choices) {
			while (rowIndex < field.customAttribute.rows.choices.length) {
				addRowHeader(rowIndex);
				addColumns(rowIndex);
				rowIndex++;
			}
		}
	}

	function addColumns(rowIndex: number) {
		if (field.customAttribute?.columns?.choices && field.customAttribute?.rows?.choices) {
			for (const [columnIndex, columnChoice] of field.customAttribute.columns.choices.entries()) {
				const rowChoice = field.customAttribute.rows.choices[rowIndex];

				gridMaster.push({
					label: '',
					value: '',
					type: 'radio',
					radioName: rowChoice.value,
					radioID: `${prefix}${columnIndex}-${rowIndex}`,
					column: columnChoice,
					row: rowChoice
				});
			}
		}
	}

	function addRowHeader(index: number) {
		if (field.customAttribute?.rows?.choices) {
			gridMaster.push({
				label: field.customAttribute.rows.choices[index].label,
				value: field.customAttribute.rows.choices[index].value,
				type: 'row-header'
			});
		}
	}

	export function validateUserInput(): ValidationResult {
		let errorResult: ValidationError = { field: field, errors: [] };

		for (const rowChoice of field.customAttribute?.rows?.choices ?? []) {
			if (!field.htmlAttributes.value[rowChoice.value]) {
				errorResult.errors.push(
					`${field.labelAttributes?.label} - Row (${rowChoice.label}) is missing a value`
				);
			}
		}

		return errorResult;
	}

	$: columnLength = field.customAttribute?.columns?.choices?.length ?? 0;

	function isChecked(item: GridMaster) {
		if (item.row?.value === undefined || item.column?.value === undefined) {
			return false;
		}

		return field.htmlAttributes.value[item.row.value] == item.column.value;
	}

	function radioChanged(gridMaster: GridMaster) {
		if (checkboxGroups) {
			for (const name in checkboxGroups) {
				const checkbox = checkboxGroups[name];

				if (
					checkbox &&
					checkbox.checked &&
					gridMaster.column &&
					gridMaster.row?.value !== undefined &&
					gridMaster.column.value !== undefined
				) {
					field.htmlAttributes.value[gridMaster.row.value] = gridMaster.column.value;
					$conditionManager.EvaluateFieldValue(undefined, field);
				}
			}
		}
	}

	export function isEmpty() {
		return !isFilled();
	}

	export function isFilled() {
		if (checkboxGroups) {
			for (const name in checkboxGroups) {
				const checkbox = checkboxGroups[name];
				if (checkbox && checkbox.checked) {
					return true;
				}
			}
		}

		return false;
	}
</script>

<GroupSlot bind:field>
	<ComponentLabel {field} />

	<div
		class="container"
		style:grid-template-columns={`2fr repeat(${columnLength},1fr)`}
		on:pointerleave
		on:pointerenter
	>
		{#each gridMaster as item, columnIndex}
			<div>
				{#if item.type == 'column-header' || item.type == 'row-header'}
					<span
						class:column-header={item.type == 'column-header'}
						class:row-header={item.type == 'row-header'}
					>
						{item.label}
					</span>
				{/if}

				{#if item.type == 'spacer'}
					{@html item.label}
				{/if}

				{#if item.type == 'radio'}
					<CheckboxRadioCommon bind:field label={''} id={item.radioID ?? ''}>
						<input
							{...field.htmlAttributes}
							{...convertDataAttributes(field.dataAttributes)}
							type="radio"
							id={item.radioID}
							name={`${item.radioName}`}
							bind:this={checkboxGroups[item.radioID ?? '']}
							checked={isChecked(item)}
							on:change={() => radioChanged(item)}
							on:change={componentOptions?.events?.onchange}
							on:input={componentOptions?.events?.oninput}
							on:blur={componentOptions?.events?.onblur}
							on:focus={componentOptions?.events?.onfocus}
							on:invalid={componentOptions?.events?.oninvalid}
						/>
					</CheckboxRadioCommon>
					<div class="line" />
				{:else}
					<!-- Line for the row column -->
					<div class="line" style="margin-top:16px" />
				{/if}
			</div>
		{/each}
	</div>
</GroupSlot>

<style>
	.container {
		display: grid;
		margin-top: 20px;
		grid-row-gap: 7px;
	}
	.column-header {
		font-weight: 500;
		text-decoration: underline;
	}
	.row-header {
		font-weight: 500;
	}
	.line {
		height: 3px;
		border-bottom: 1px solid black;
	}
</style>
