<script lang="ts">
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import type { Field, FormTab, ComponentOptions } from '#lib/Utils/types';
	import { opts, selectedField } from '#lib/Utils/store';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { QuickMenuUtils } from '#lib/Form/QuickMenu/QuickMenuUtils';
	import { scrollTo } from '#lib/Utils/Utils';
	import { toast } from '#lib/toast';

	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;

	let size = '18px';
	const enableAlternate = true;

	$: canMoveUp = DefinitionManager.canMoveField(tab.id, field, -1);
	$: canMoveDown = DefinitionManager.canMoveField(tab.id, field, 1);

	function move(direction: -1 | 1) {
		if (!DefinitionManager.moveFieldByDirection(tab.id, field, direction)) {
			return;
		}
		selectedField.set(field);
		scrollTo(field);
		toast.success(direction === -1 ? 'Field moved up' : 'Field moved down');
	}

	async function duplicate() {
		const newField = await DefinitionManager.copyField(tab.id, field);
		if (newField) {
			selectedField.set(newField);
			scrollTo(newField);
			toast.success('Field duplicated');
		}
	}

	function remove() {
		if ($opts.confirmRemoveField && !confirm('Are you sure you want to delete this field?')) {
			return;
		}
		DefinitionManager.deleteField(tab.id, field, false);
		toast.success('Field deleted');
	}
</script>

<div class="menu" role="toolbar" aria-label="Field actions">
	{#if !$opts.disableDragNDropComponents}
		<span class="drag-grip" title="Drag to reorder field" aria-hidden="true">
			<Icon type="VerticalGrip" size={size} fill="currentColor" />
		</span>
	{/if}

	{#if !componentOptions.disabledQuickMenu?.edit}
		<button
			type="button"
			class="menu-button"
			title="Edit field"
			aria-label="Edit field"
			on:click={() => QuickMenuUtils.editField(field)}
		>
			<Icon type="Settings" enableAlternate={enableAlternate} bind:size />
		</button>
	{/if}

	{#if !$opts.disableDragNDropComponents}
		<button
			type="button"
			class="menu-button"
			title="Move field up"
			aria-label="Move field up"
			disabled={!canMoveUp}
			on:click={() => move(-1)}
		>
			<Icon type="ArrowUp" size={size} />
		</button>
		<button
			type="button"
			class="menu-button"
			title="Move field down"
			aria-label="Move field down"
			disabled={!canMoveDown}
			on:click={() => move(1)}
		>
			<Icon type="ArrowDown" size={size} />
		</button>
	{/if}

	{#if !componentOptions.disabledQuickMenu?.copy}
		<button
			type="button"
			class="menu-button"
			title="Duplicate field"
			aria-label="Duplicate field"
			on:click={duplicate}
		>
			<Icon type="Copy" enableAlternate={enableAlternate} bind:size />
		</button>
	{/if}

	{#if !componentOptions.disabledQuickMenu?.delete}
		<button
			type="button"
			class="menu-button menu-button-danger"
			title="Delete field"
			aria-label="Delete field"
			on:click={remove}
		>
			<Icon type="Delete" enableAlternate={enableAlternate} alternateFill="red" bind:size />
		</button>
	{/if}
</div>

<style>
	.menu {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 2px;
		padding: 3px 4px;
		border: 1px solid #d7dde5;
		border-radius: 8px;
		background: var(--sfb-surface, #ffffff);
		box-shadow: 0 2px 8px rgba(15, 23, 42, 0.12);
	}

	.drag-grip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 28px;
		color: #64748b;
		cursor: grab;
	}

	.menu-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: #334155;
		cursor: pointer;
	}

	.menu-button:hover:not(:disabled) {
		background: #eff6ff;
	}

	.menu-button:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}

	.menu-button:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.menu-button-danger:hover:not(:disabled) {
		background: #fef2f2;
	}

	@media (max-width: 900px) {
		.menu {
			display: none;
		}
	}
</style>
