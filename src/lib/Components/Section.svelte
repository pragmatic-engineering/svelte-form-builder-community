<script lang="ts">
	import type { ComponentOptions, Field, FormTab } from '#lib/Utils/types';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import { getSectionConfig, type SectionConfig } from '#lib/lib/SectionUtils';
	import { rendering, view } from '#lib/Utils/store';

	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;
	void componentOptions;
	void tab;

	export let sectionConfig: SectionConfig = getSectionConfig(field);
	export let sectionCollapsed = false;
	export let sectionToggle: (() => void) | undefined = undefined;
	export let repeatIndex = 0;
	export let onAddRepeat: (() => void) | undefined = undefined;
	export let onRemoveRepeat: (() => void) | undefined = undefined;
</script>

<GroupSlot bind:field>
	<div class="sfb-section-header" class:is-clone={repeatIndex > 0}>
		<div class="sfb-section-title">
			<ComponentLabel {field} />
			{#if $view != 'build' && repeatIndex > 0}
				<span class="sfb-section-repeat-label">
					{sectionConfig.repeatLabel} {repeatIndex + 1}
				</span>
			{/if}
		</div>
		<div class="sfb-section-actions">
			{#if $view != 'build' && sectionConfig.collapsible && sectionToggle}
				<button
					type="button"
					class="sfb-section-button"
					aria-expanded={!sectionCollapsed}
					aria-label={sectionCollapsed ? 'Expand section' : 'Collapse section'}
					on:click={sectionToggle}
				>
					{sectionCollapsed ? 'Expand' : 'Collapse'}
				</button>
			{/if}
			{#if $rendering && sectionConfig.repeatable}
				{#if repeatIndex === 0 && onAddRepeat}
					<button
						type="button"
						class="sfb-section-button"
						aria-label={`Add ${sectionConfig.repeatLabel}`}
						on:click={onAddRepeat}
					>
						Add {sectionConfig.repeatLabel}
					</button>
				{/if}
				{#if repeatIndex > 0 && onRemoveRepeat}
					<button
						type="button"
						class="sfb-section-button danger"
						aria-label={`Remove ${sectionConfig.repeatLabel}`}
						on:click={onRemoveRepeat}
					>
						Remove
					</button>
				{/if}
			{/if}
			{#if $view == 'build' && sectionConfig.repeatable}
				<span class="sfb-section-tag">Repeatable</span>
			{/if}
		</div>
	</div>
</GroupSlot>

<style>
	.sfb-section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		padding: 8px 10px;
		border-bottom: 1px solid var(--sfb-border, #e2e8f0);
		box-sizing: border-box;
	}

	.sfb-section-header.is-clone {
		border-top: 1px dashed var(--sfb-border, #cbd5e1);
	}

	.sfb-section-title {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		font-weight: 600;
	}

	.sfb-section-repeat-label,
	.sfb-section-tag {
		font-size: 12px;
		font-weight: 500;
		color: var(--sfb-text-muted, #64748b);
	}

	.sfb-section-actions {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.sfb-section-button {
		padding: 5px 10px;
		border: 1px solid var(--sfb-border, #cbd5e1);
		border-radius: 6px;
		background: var(--sfb-surface, #ffffff);
		color: var(--sfb-text, #1f2937);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}

	.sfb-section-button:hover {
		border-color: var(--sfb-accent, #2563eb);
	}

	.sfb-section-button.danger {
		color: var(--sfb-danger, #b91c1c);
	}

	.sfb-section-button:focus-visible {
		outline: 2px solid var(--sfb-accent, #2563eb);
		outline-offset: 1px;
	}
</style>
