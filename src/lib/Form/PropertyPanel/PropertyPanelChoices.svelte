<script lang="ts">
	import { nanoid } from 'nanoid';
	import Checkbox from '#lib/Form/PropertyPanel/PropertyPanelUtilities/Checkbox.svelte';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { opts } from '#lib/Utils/store';
	import type { ChoiceConfiguration, ChoiceElement, Field } from '#lib/Utils/types';
	import { LibraryPrefix } from '#lib/Utils/Utils';
	import { onMount } from 'svelte';

	export let field: Field;
	void field;
	export let choiceConfiguration: ChoiceConfiguration | undefined;
	export let customAttribute: any = undefined;

	let showBulkAdd = false;
	let valueElements: HTMLInputElement[] = [];
	let labelElements: HTMLInputElement[] = [];
	$: valueElements = (choiceConfiguration?.choices ?? [])
		.map((i) => i.valueElement)
		.filter(Boolean) as HTMLInputElement[];
	$: labelElements = (choiceConfiguration?.choices ?? [])
		.map((i) => i.labelElement)
		.filter(Boolean) as HTMLInputElement[];

	// $: {
	//   console.log(valueElements, labelElements);
	// }

	function addChoice(choice?: ChoiceElement) {
		if (!choiceConfiguration?.choices && choiceConfiguration) {
			choiceConfiguration.choices = [];
		}
		if (choiceConfiguration?.choices) {
			choiceConfiguration.choices = [...choiceConfiguration?.choices, choice ?? getNewChoice()];
		}
	}

	function getNewChoice(): ChoiceElement {
		let choice: ChoiceElement = {};

		if ($opts.builderAPIEvents?.onAddChoice) {
			$opts.builderAPIEvents?.onAddChoice?.call(
				undefined,
				{ choice, choiceConfiguration, customAttribute },
				field
			);
		}

		return choice;
	}

	function deleteChoice(choice: ChoiceElement) {
		if (choiceConfiguration) {
			choiceConfiguration.choices = choiceConfiguration.choices?.filter((x) => x != choice);
		}
	}

	//Don't allow tabbing when label is empty
	function onKeyDownLabel(e: KeyboardEvent) {
		if (e.key != 'Tab') {
			return;
		}

		if (e.currentTarget && !(e.currentTarget as HTMLInputElement).value) {
			e.preventDefault();
		}
	}

	//If the value input has a value and the user is hitting tab in the last value input, go ahead and create a new choice
	function onKeyDownValue(e: KeyboardEvent) {
		if (e.key != 'Tab') {
			return;
		}

		const lastValueElement = valueElements.at(-1);
		if (lastValueElement && !lastValueElement.value) {
			e.preventDefault();
		}

		if (lastValueElement && lastValueElement.value && valueElements.at(-1) == e.currentTarget) {
			addChoice();
			setTimeout(() => {
				labelElements.at(-1)?.focus();
			}, 0);
		}
	}

	let bulkAddTextArea: HTMLTextAreaElement;
	function doBulkAdd() {
		var lines = bulkAddTextArea.value.split('\n');
		for (var i = 0; i < lines.length; i++) {
			const line = lines[i].trim();
			if (line) {
				const split = line.split('|');
				const choice: ChoiceElement = {};
				if (split[0]) {
					choice.label = split[0];
					choice.value = split[0];
				}
				if (split[1]) {
					choice.value = split[1];
				}
				addChoice(choice);
			}
		}

		bulkAddTextArea.value = '';
		showBulkAdd = false;
	}

	onMount(() => {
		if (!choiceConfiguration) {
			choiceConfiguration = { choices: [] };
		}
	});
</script>

{#if choiceConfiguration && field.componentName == 'Select'}
	<Checkbox
		bind:value={choiceConfiguration.initialBlankChoice}
		id={`${LibraryPrefix}-${nanoid(10)}`}
		label="Initial Blank Value"
	/>
{/if}

{#if choiceConfiguration && (field.componentName == 'Checkbox Group' || field.componentName == 'Radio Group')}
	<Checkbox
		bind:value={choiceConfiguration.enableOther}
		id={`${LibraryPrefix}-${nanoid(10)}`}
		label="Enable 'Other'"
	/>
{/if}

{#if choiceConfiguration && (field.componentName == 'AutoComplete' || field.componentName == 'Table')}
	<Checkbox
		bind:value={choiceConfiguration.enableOther}
		id={`${LibraryPrefix}-${nanoid(10)}`}
		label="Allow Other Choices"
	/>
{/if}

<div class="choices-list">
	{#if choiceConfiguration && choiceConfiguration.choices}
		{#each choiceConfiguration.choices as choice, i (i)}
			<div class="choice-card">
				<div class="choice-field">
					<label for={`${LibraryPrefix}-${field.htmlAttributes?.id ?? 'choice'}-label-${i}`}>Label</label>
					<input
						type="text"
						id={`${LibraryPrefix}-${field.htmlAttributes?.id ?? 'choice'}-label-${i}`}
						bind:this={choice.labelElement}
						bind:value={choice.label}
						on:keydown={(e) => onKeyDownLabel(e)}
					/>
				</div>
				<div class="choice-field">
					<label for={`${LibraryPrefix}-${field.htmlAttributes?.id ?? 'choice'}-value-${i}`}>Value</label>
					<input
						type="text"
						id={`${LibraryPrefix}-${field.htmlAttributes?.id ?? 'choice'}-value-${i}`}
						bind:this={choice.valueElement}
						bind:value={choice.value}
						on:keydown={(e) => onKeyDownValue(e)}
					/>
				</div>
				<button
					type="button"
					class="delete-choice"
					aria-label={`Delete choice ${choice.label ?? i + 1}`}
					title="Delete choice"
					on:click={() => deleteChoice(choice)}
				>
					<Icon type="Delete" fill="#b91c1c" size="18" />
				</button>
			</div>
		{/each}
	{/if}
</div>

<button type="button" class="tool-button add-choice" on:click={() => addChoice()}>
	Add choice
	<Icon size="18px" type="CirclePlus" />
</button>

<div class="choice-tools">
	<button type="button" class="tool-button" on:click={() => (showBulkAdd = true)}>Bulk add</button>
	<button
		type="button"
		class="tool-button"
		on:click={() => {
			if (choiceConfiguration) {
				choiceConfiguration.choices = undefined;
			}
		}}>Clear all</button
	>
</div>

{#if showBulkAdd}
	<p class="bulk-help">Paste one choice per line. Use | to split Label|Value.</p>

	<div class="bulk-add">
		<textarea
			bind:this={bulkAddTextArea}
			class="bulk-add-textarea"
			rows="8"
			aria-label="Bulk choices"
		></textarea>
		<button type="button" class="tool-button" on:click={doBulkAdd}>Save choices</button>
	</div>
{/if}

<style>
	.choices-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 8px;
	}

	.choice-card {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
		align-items: end;
		gap: 8px;
		padding: 10px;
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		background: #f8fafc;
	}

	.choice-field {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.choice-field label {
		font-size: 12px;
		font-weight: 500;
		color: #475569;
	}

	.choice-field input {
		width: 100%;
	}

	.delete-choice {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 1px solid #fecaca;
		border-radius: 7px;
		background: var(--sfb-surface, #ffffff);
		cursor: pointer;
	}

	.delete-choice:hover {
		background: #fef2f2;
	}

	.delete-choice:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.add-choice {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-bottom: 8px;
	}

	.bulk-add-textarea {
		width: 100%;
		min-height: 120px;
	}

	.bulk-help {
		margin: 8px 0;
		font-size: 13px;
		color: #475569;
	}

	.bulk-add {
		display: flex;
		flex-direction: column;
		gap: 8px;
		align-items: flex-start;
	}

	.choice-tools {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}

	@media (max-width: 900px) {
		.choice-card {
			grid-template-columns: 1fr auto;
		}

		.choice-card .choice-field:first-child {
			grid-column: 1 / -1;
		}

		.delete-choice {
			width: 44px;
			height: 44px;
		}
	}
</style>
