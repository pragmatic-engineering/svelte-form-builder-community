<script lang="ts">
	import Svelecte from 'svelecte';
	import { createEventDispatcher } from 'svelte';
	import { mainDefinition } from '#lib/Utils/store';
	import { GetComponentSelectionMetaData } from '#lib/lib/DefaultAttributeMap';
	import type { GroupItemField } from '#lib/Utils/types';
	import { validConditionComponents } from '#lib/Conditions/UI/ConditionUITypes';

	export let selectedValues: any;
	export let multiple: boolean;
	export let label: string = 'FIELD';
	export let placeholder = 'Select';
	export let closeAfterSelect: boolean = false;
	export let onChange: ((event: any) => void) | undefined = undefined;

	const dispatch = createEventDispatcher();

	let options: GroupItemField[] = [];

	let hasData = false;
	$: {
		if ($mainDefinition.length) {
			options = [];
			hasData = false;

			for (const definition of $mainDefinition) {
				let groupItem: GroupItemField = { groupHeader: definition.tab?.label as string, items: [] };

				for (const rows of definition.rows) {
					for (const field of rows.fields) {
						//Only show Components that would have some type of input. For example, we would exclude Header and Paragraph
						if (!validConditionComponents.includes(field.componentName)) {
							continue;
						}

						const metaData = GetComponentSelectionMetaData(field.componentName);

						groupItem.items.push({
							value: field.htmlAttributes.name as string,
							text: (field.labelAttributes?.label as string) || field.componentName
						});
						void metaData;
						hasData = true;
					}
				}

				options.push(groupItem);
			}
		}

		if (!hasData) {
			options = [
				{
					groupHeader: 'Add at least 1 Form Field must be added',
					items: [
						{
							value: '',
							text: ''
						}
					]
				}
			];
		}
	}
</script>

{#key $mainDefinition}
	{#if label}
		<b>{label}</b>
	{/if}
	<Svelecte
		{options}
		groupLabelField="groupHeader"
		groupItemsField="items"
		bind:value={selectedValues}
		{placeholder}
		onChange={(event: any) => {
			dispatch('change', event);
			onChange?.(event);
		}}
		{multiple}
		{closeAfterSelect}
	/>
{/key}
