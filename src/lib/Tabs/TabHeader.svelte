<script lang="ts">
	import { get } from 'svelte/store';
	import { DragNDropTabs } from '#lib/Tabs/DragNDrop';
	import { mainDefinition, opts, tabPropertiesOpen, view } from '#lib/Utils/store';
	import type { FormTab } from '#lib/Utils/types';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import TabProperties from '#lib/Tabs/TabPropertyPanel.svelte';
	import { convertDataAttributes, LibraryPrefix } from '#lib/Utils/Utils';
	import { TabManager } from '#lib/Tabs/TabManager';

	let DnD = new DragNDropTabs();

	$: activeTab = Array.isArray($mainDefinition)
		? $mainDefinition.find((item) => item.tab?.tabOrder === $opts.activeTabOrderValue)?.tab
		: undefined;

	function onTabKeydown(event: KeyboardEvent, tab: FormTab | undefined) {
		if (!tab) {
			return;
		}
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			TabManager.activateTab(tab.tabOrder);
		}
	}

	function toggleTabProperties() {
		if (!activeTab) {
			return;
		}
		$tabPropertiesOpen = !$tabPropertiesOpen;
	}

	function deleteTab(tab: FormTab | undefined) {
		if (!tab) {
			return;
		}
		TabManager.deleteTab(tab, $opts.confirmRemoveTab);
		if (!get(mainDefinition).some((definition) => definition.tab === tab)) {
			$tabPropertiesOpen = false;
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && $tabPropertiesOpen) {
			$tabPropertiesOpen = false;
		}
	}
</script>

<svelte:window on:keydown={handleKeydown} />

{#if $view != 'settings' && $view != 'conditions'}
	<div class="tab-header-row">
		<ul role="tablist" aria-label="Form tabs">
			{#each $mainDefinition as formDefinition}
				{#if formDefinition.tab}
					{@const tab = formDefinition.tab}
					{@const isActive = $opts.activeTabOrderValue === tab.tabOrder}
					<li
						id="{LibraryPrefix}-tab-{tab.label}"
						data-sfb-tab-id={tab.id}
						{...convertDataAttributes(tab.dataAttributes)}
						on:dragstart={(e) => $view == 'build' && !$opts.disableDragNDropTabs && DnD.tabDragStart(e, tab)}
						on:dragover={(e) => $view == 'build' && !$opts.disableDragNDropTabs && DnD.tabDragOver(e, tab)}
						on:dragend={(e) => $view == 'build' && !$opts.disableDragNDropTabs && DnD.tabDragEnd(e, tab)}
						draggable={$view == 'build' && !$opts.disableDragNDropTabs}
						class:active={isActive}
						role="presentation"
					>
						<div class="tab-item">
							<button
								type="button"
								class="tab-button"
								role="tab"
								aria-selected={isActive}
								on:click={() => TabManager.activateTab(tab.tabOrder)}
								on:keydown={(event) => onTabKeydown(event, tab)}
							>
								{tab.label}
							</button>
						</div>
					</li>
				{/if}
			{/each}

			{#if $view == 'build'}
				<li class="add-tab-item">
					<button
						type="button"
						class="add-tab-button"
						aria-label="Add tab"
						title="Add tab"
						on:click={() => TabManager.addTab()}
					>
						<Icon type="SquarePlus" />
					</button>
				</li>
			{/if}
		</ul>

		{#if $view == 'build' && activeTab}
			<div class="tab-actions" role="group" aria-label="Active tab actions">
				<button
					type="button"
					class="tab-action-button"
					class:active={$tabPropertiesOpen}
					aria-label="Tab settings"
					title="Tab settings"
					aria-pressed={$tabPropertiesOpen}
					on:click={toggleTabProperties}
				>
					<Icon type="Settings" size="20px" />
				</button>
				<button
					type="button"
					class="tab-action-button danger"
					aria-label="Delete tab"
					title="Delete tab"
					on:click={() => deleteTab(activeTab)}
				>
					<Icon type="Delete" size="20px" />
				</button>
			</div>
		{/if}
	</div>

	{#if $view == 'build' && $tabPropertiesOpen && activeTab}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="tab-properties-backdrop" on:click={() => ($tabPropertiesOpen = false)}></div>
		{#key activeTab.id}
			<TabProperties tab={activeTab} />
		{/key}
	{/if}
{/if}

<style>
	.tab-header-row {
		display: flex;
		align-items: stretch;
		gap: 6px;
		padding-right: 8px;
		border-bottom: 1px solid #dee2e6;
	}

	ul {
		flex: 1 1 auto;
		min-width: 0;
		display: flex;
		flex-wrap: nowrap;
		gap: 4px;
		padding-left: 0;
		padding-right: 0;
		margin: 0;
		list-style: none;
		overflow-x: auto;
		scrollbar-width: thin;
	}

	li {
		display: flex;
		align-items: center;
		flex: 0 0 auto;
		margin-bottom: -1px;
		color: #1f2937;
	}

	.tab-item {
		display: flex;
		align-items: center;
		gap: 2px;
		border: 1px solid transparent;
		border-top-left-radius: 6px;
		border-top-right-radius: 6px;
	}

	.tab-item:hover {
		border-color: #e2e8f0 #e2e8f0 #dee2e6;
	}

	li.active > .tab-item {
		background-color: var(--svelte-fb-active-tab-background-color, #eff6ff);
		border-color: #dee2e6 #dee2e6 #ffffff;
	}

	.tab-button {
		min-height: 40px;
		padding: 8px 14px;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 500;
		cursor: pointer;
		white-space: nowrap;
	}

	.tab-button:focus-visible,
	.add-tab-button:focus-visible,
	.tab-action-button:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: -2px;
		border-radius: 4px;
	}

	li.active .tab-button {
		color: var(--svelte-fb-active-tab-color, #1d4ed8);
		font-weight: 600;
	}

	.add-tab-item {
		padding: 2px 4px;
	}

	.add-tab-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 6px;
		background: transparent;
		color: #475569;
		cursor: pointer;
	}

	.add-tab-button:hover {
		background: #f1f5f9;
		border-color: #e2e8f0;
	}

	.tab-actions {
		display: flex;
		align-items: center;
		gap: 4px;
		flex: 0 0 auto;
	}

	.tab-action-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 6px;
		background: transparent;
		color: #475569;
		cursor: pointer;
	}

	.tab-action-button:hover {
		background: #f1f5f9;
		border-color: #e2e8f0;
	}

	.tab-action-button.active {
		background: #eff6ff;
		border-color: #bfdbfe;
		color: #1d4ed8;
	}

	.tab-action-button.danger:hover {
		background: #fef2f2;
		color: #b91c1c;
	}

	.tab-properties-backdrop {
		display: none;
	}

	@media (max-width: 900px) {
		.tab-button {
			min-height: 44px;
		}

		.add-tab-button,
		.tab-action-button {
			width: 44px;
			height: 44px;
		}

		.tab-properties-backdrop {
			display: block;
			position: fixed;
			inset: 0;
			z-index: 120;
			background: rgba(15, 23, 42, 0.35);
		}
	}
</style>
