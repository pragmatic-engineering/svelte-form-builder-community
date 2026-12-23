<script lang="ts">
	import Svelecte from 'svelecte';
	import { mainDefinition } from '#lib/Utils/store';
	import type { GroupItem } from '#lib/Utils/types';

	export let selectedValues: any;
	export let multiple: boolean;
	export let label: string = 'TAB';

	let options: GroupItem[] = [];

	$: {
		if ($mainDefinition.length) {
			options = [];

			for (const definition of $mainDefinition) {
				if (definition.tab) {
					options.push({
						value: definition.tab.label as string,
						text: definition.tab.label as string
					});
				}
			}
		}
	}
</script>

{#key $mainDefinition}
	<b>{label}</b>
	<Svelecte {options} bind:value={selectedValues} {multiple} labelField="text" valueField="value" />
{/key}
