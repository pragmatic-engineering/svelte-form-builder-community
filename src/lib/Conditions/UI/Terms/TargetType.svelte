<script lang="ts">
	import Svelecte from 'svelecte';
	import type { FieldInfo, GroupItem, TargetOption } from '#lib/Utils/types';
	import { GetTargetsForComponent, targetFriendlyNames } from '#lib/Conditions/UI/ConditionUITypes';
	import DisplayContentsWrapper from '#lib/Utils/MiscComponents/DisplayContentsWrapper.svelte';

	export let selectedFieldName: string;
	export let selectedFieldInfo: FieldInfo;
	export let selectedTarget: TargetOption | undefined;

	let targetOptions: GroupItem[] = [];
	$: {
		targetOptions = [];

		if (selectedFieldName) {
			const targetsForComponent = GetTargetsForComponent(selectedFieldInfo.field.componentName);
			for (const targetType of targetsForComponent) {
				targetOptions.push({
					value: targetType,
					text: targetFriendlyNames[targetType]
				});
			}
		}
	}
</script>

{#if targetOptions}
	{#key targetOptions}{/key}
{/if}
<DisplayContentsWrapper showIf={targetOptions.length > 0}>
	<b>TARGET</b>
	<Svelecte options={targetOptions} bind:value={selectedTarget} />
</DisplayContentsWrapper>
