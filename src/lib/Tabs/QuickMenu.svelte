<script lang="ts">
	import { TabManager } from '#lib/Tabs/TabManager';
	import type { FormTab } from '#lib/Utils/types';
	import { opts, tabPropertiesOpen } from '#lib/Utils/store';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	export let tab: FormTab;
</script>

<div class="tab-quick-menu">
	<button
		type="button"
		class="tab-action-button"
		aria-label="Tab settings"
		title="Tab settings"
		class:active={$tabPropertiesOpen}
		on:click={() => {
			$tabPropertiesOpen = !$tabPropertiesOpen;
		}}
	>
		<Icon type="Settings" enableAlternate={true} alternateFill="blue" size="20px" />
	</button>
	<button
		type="button"
		class="tab-action-button danger"
		aria-label="Delete tab"
		title="Delete tab"
		on:click={() => {
			TabManager.deleteTab(tab, $opts.confirmRemoveTab);
		}}
	>
		<Icon type="Delete" enableAlternate={true} alternateFill="red" size="20px" />
	</button>
</div>

<style>
	.tab-quick-menu {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		padding-right: 2px;
	}

	.tab-action-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: #475569;
		cursor: pointer;
	}

	.tab-action-button:hover {
		background: rgba(15, 23, 42, 0.08);
	}

	.tab-action-button.active {
		background: rgba(37, 99, 235, 0.14);
	}

	.tab-action-button:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	@media (max-width: 900px) {
		.tab-action-button {
			width: 44px;
			height: 44px;
		}
	}
</style>
