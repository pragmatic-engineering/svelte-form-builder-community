<script lang="ts">
	import type { Field, FormDefinition, FormTab } from '#lib/Utils/types';
	import { collapsedSections, fieldRenderVersions, mainDefinition } from '#lib/Utils/store';
	import { CScope } from '#lib/Utils/Utils';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import {
		addSectionRepeat,
		getRepeatHeaderInfo,
		getSectionConfig,
		getSectionGroups,
		removeSectionRepeat
	} from '#lib/lib/SectionUtils';
	import { fade } from 'svelte/transition';
	import { toast } from '#lib/toast';
	import SectionField from '#lib/Views/SectionField.svelte';

	export let definition: FormDefinition;
	export let tab: FormTab;

	function computeSectionGroups(def: FormDefinition, _definitions: unknown) {
		void _definitions;
		return getSectionGroups(def);
	}

	$: sectionGroups = computeSectionGroups(definition, $mainDefinition);

	function sectionPropsFor(field: Field, collapsedState: Record<string, boolean>) {
		if (field.componentName !== 'Section') {
			return {};
		}

		const config = getSectionConfig(field);
		const meta = getRepeatHeaderInfo(field);
		const sourceSectionId = meta?.sourceSectionId ?? field.htmlAttributes?.id ?? '';
		return {
			sectionConfig: config,
			sectionCollapsed: collapsedState[sourceSectionId] ?? config.collapsed,
			sectionToggle: () => {
				collapsedSections.update((state) => ({
					...state,
					[sourceSectionId]: !(state[sourceSectionId] ?? config.collapsed)
				}));
			},
			repeatIndex: meta?.repeatIndex ?? 0,
			onAddRepeat: meta
				? undefined
				: () => {
						if (!addSectionRepeat(sourceSectionId)) {
							toast.warning('Maximum repeats reached');
						}
					},
			onRemoveRepeat: meta
				? () => removeSectionRepeat(sourceSectionId, meta.repeatIndex)
				: undefined
		};
	}
</script>

{#snippet fieldControl(field: Field)}
	{@const componentImport = DefinitionManager.getFieldComponent(field)}
	{#if componentImport}
		{#key $fieldRenderVersions[field.htmlAttributes?.id ?? ''] ?? 0}
			<div
				class="{CScope('control')} col"
				style:display={field.hidden ? 'none' : undefined}
				data-sfb-field-id={field.htmlAttributes.id}
			>
				<span class={CScope('component-wrap')}>
					<SectionField
						{field}
						{componentImport}
						{tab}
						sectionProps={sectionPropsFor(field, $collapsedSections)}
					/>
				</span>
			</div>
		{/key}
	{:else}
		<p>
			A Component with name <b>{field.componentName}</b> was not provided -- Check the imports
			provided in the <b>componentOptions</b> prop & case sensitivity of componentName
		</p>
	{/if}
{/snippet}

{#snippet renderRow(row: FormDefinition['rows'][number])}
	<div class={CScope('container')}>
		<div class={CScope('row')} id={row.rowID.toString()} in:fade={{ duration: 120 }}>
			{#each row.fields as field (field.htmlAttributes.id)}
				{@render fieldControl(field)}
			{/each}
		</div>
	</div>
{/snippet}

{#each sectionGroups as group (group.key)}
	{#if group.sectionField}
		{@const sectionId = group.sectionField.htmlAttributes?.id ?? group.key}
		{@const collapsed = $collapsedSections[sectionId] ?? group.config.collapsed}
		<div
			class="sfb-section-field"
			data-sfb-section-id={sectionId}
			style:display={($fieldRenderVersions[sectionId] ?? 0) >= 0 && group.sectionField.hidden
				? 'none'
				: undefined}
		>
			{#each group.instances as instance (instance.headerField?.htmlAttributes?.id ?? instance.repeatIndex)}
				<div class="sfb-section-instance">
					{#if instance.headerRow}
						{@render renderRow(instance.headerRow)}
					{/if}
					<div
						class="sfb-section-body"
						class:collapsed
						style:display={collapsed ? 'none' : undefined}
					>
						{#each instance.rows as bodyRow}
							{@render renderRow(bodyRow)}
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{:else}
		{#each group.instances as instance}
			{#each instance.rows as bodyRow}
				{@render renderRow(bodyRow)}
			{/each}
		{/each}
	{/if}
{/each}

<style>
	.sfb-section-field {
		margin-bottom: 10px;
		border: 1px solid var(--sfb-border, #e2e8f0);
		border-radius: 8px;
		overflow: hidden;
	}

	.sfb-section-body {
		padding: 8px 4px 0;
	}
</style>
