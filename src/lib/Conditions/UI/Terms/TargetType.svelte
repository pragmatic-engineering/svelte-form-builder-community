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

{#if targetOptions.length > 0}
	<DisplayContentsWrapper showIf={true}>
		<b>TARGET</b>
		<Svelecte
			options={targetOptions}
			bind:value={selectedTarget}
			labelField="text"
			valueField="value"
		/>
	</DisplayContentsWrapper>
{/if}
