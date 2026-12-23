<script lang="ts">
	import { get } from 'svelte/store';
	import { DragNDropTabs } from '#lib/Tabs/DragNDrop';
	import { mainDefinition, opts, rendering, tabPropertiesOpen, view } from '#lib/Utils/store';
	import type { FormTab } from '#lib/Utils/types';
	import { validateUserInputs } from '#lib/lib/Validation';
	import { toast } from '#lib/toast';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import TabProperties from '#lib/Tabs/TabPropertyPanel.svelte';
	import { convertDataAttributes, LibraryPrefix } from '#lib/Utils/Utils';
	import { TabManager } from '#lib/Tabs/TabManager';

	let DnD = new DragNDropTabs();

	$: pages = Array.isArray($mainDefinition)
		? $mainDefinition.filter((item) => Boolean(item.tab))
		: [];
	$: activeIndex = pages.findIndex((item) => item.tab?.tabOrder === $opts.activeTabOrderValue);
	$: activeTab = activeIndex >= 0 ? pages[activeIndex]?.tab : undefined;
	let validationErrors: string[] = [];

	function validateCurrentPage() {
		const currentTab = pages[activeIndex]?.tab;
		const errors = currentTab
			? validateUserInputs(currentTab).flatMap((result) => result.errors)
			: [];
		validationErrors = errors;
		if (errors.length) {
			toast.error(errors[0] ?? 'Please fix the errors on this page.');
			return false;
		}
		return true;
	}

	function selectTab(tab: FormTab | undefined) {
		if (!tab) {
			return;
		}
		if ($rendering && $opts.validatePages !== false) {
			const targetIndex = pages.findIndex((item) => item.tab?.id === tab.id);
			if (targetIndex > activeIndex && !validateCurrentPage()) {
				return;
			}
		}
		validationErrors = [];
		TabManager.activateTab(tab.tabOrder);
	}

	function nextPage() {
		if (activeIndex < 0 || activeIndex >= pages.length - 1) {
			return;
		}
		if ($opts.validatePages !== false && !validateCurrentPage()) {
			return;
		}
		validationErrors = [];
		TabManager.activateTab(pages[activeIndex + 1].tab?.tabOrder);
	}

	function previousPage() {
		if (activeIndex <= 0) {
			return;
		}
		validationErrors = [];
		TabManager.activateTab(pages[activeIndex - 1].tab?.tabOrder);
	}

	function onTabKeydown(event: KeyboardEvent, tab: FormTab | undefined) {
		if (!tab) {
			return;
		}
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			selectTab(tab);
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
								on:click={() => selectTab(tab)}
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

	{#if $rendering && pages.length > 1}
		<div class="page-progress" data-sfb-page-progress>
			<div class="page-progress-meta">
				<span>Page {activeIndex + 1} of {pages.length}</span>
				<span>{Math.round(((activeIndex + 1) / pages.length) * 100)}%</span>
			</div>
			<div
				class="page-progress-track"
				role="progressbar"
				aria-label="Form progress"
				aria-valuemin="1"
				aria-valuemax={pages.length}
				aria-valuenow={activeIndex + 1}
			>
				<div
					class="page-progress-fill"
					style:width={`${((activeIndex + 1) / pages.length) * 100}%`}
				></div>
			</div>
			{#if validationErrors.length}
				<div class="page-errors" role="alert">
					{#each validationErrors as error}
						<p>{error}</p>
					{/each}
				</div>
			{/if}
			<div class="page-navigation">
				<button
					type="button"
					class="page-button"
					disabled={activeIndex <= 0}
					aria-label="Previous page"
					on:click={previousPage}>Back</button
				>
				{#if activeIndex < pages.length - 1}
					<button
						type="button"
						class="page-button primary"
						aria-label="Next page"
						on:click={nextPage}>Next</button
					>
				{/if}
			</div>
		</div>
	{/if}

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
		border-bottom: 1px solid var(--sfb-border, #dee2e6);
		background: var(--sfb-surface, #ffffff);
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
		color: var(--sfb-text, #1f2937);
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
		border-color: var(--sfb-border, #e2e8f0) var(--sfb-border, #e2e8f0) var(--sfb-border, #dee2e6);
	}

	li.active > .tab-item {
		background-color: var(--svelte-fb-active-tab-background-color, var(--sfb-accent-soft, #eff6ff));
		border-color: var(--sfb-border, #dee2e6) var(--sfb-border, #dee2e6)
			var(--sfb-surface, #ffffff);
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
		color: var(--svelte-fb-active-tab-color, var(--sfb-accent, #1d4ed8));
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
		color: var(--sfb-text-muted, #475569);
		cursor: pointer;
	}

	.add-tab-button:hover {
		background: var(--sfb-surface-alt, #f1f5f9);
		border-color: var(--sfb-border, #e2e8f0);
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
		color: var(--sfb-text-muted, #475569);
		cursor: pointer;
	}

	.tab-action-button:hover {
		background: var(--sfb-surface-alt, #f1f5f9);
		border-color: var(--sfb-border, #e2e8f0);
	}

	.tab-action-button.active {
		background: var(--sfb-accent-soft, #eff6ff);
		border-color: var(--sfb-accent, #bfdbfe);
		color: var(--sfb-accent, #1d4ed8);
	}

	.tab-action-button.danger:hover {
		background: #fef2f2;
		color: #b91c1c;
	}

	.page-progress {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 12px;
		border-bottom: 1px solid var(--sfb-border, #dee2e6);
		color: var(--sfb-text, #1f2937);
		background: var(--sfb-surface, #ffffff);
	}

	.page-progress-meta {
		display: flex;
		justify-content: space-between;
		font-size: 13px;
		font-weight: 500;
	}

	.page-progress-track {
		height: 7px;
		border-radius: 999px;
		background: var(--sfb-surface-alt, #e2e8f0);
		overflow: hidden;
	}

	.page-progress-fill {
		height: 100%;
		border-radius: inherit;
		background: var(--sfb-accent, #2563eb);
		transition: width 180ms ease;
	}

	.page-errors {
		padding: 8px 10px;
		border: 1px solid var(--sfb-danger, #fca5a5);
		border-radius: 7px;
		background: var(--sfb-danger-soft, #fef2f2);
		color: var(--sfb-danger, #b91c1c);
		font-size: 13px;
	}

	.page-errors p {
		margin: 2px 0;
	}

	.page-navigation {
		display: flex;
		justify-content: space-between;
		gap: 8px;
	}

	.page-button {
		min-height: 36px;
		padding: 6px 14px;
		border: 1px solid var(--sfb-border, #cbd5e1);
		border-radius: 7px;
		background: var(--sfb-surface, #ffffff);
		color: var(--sfb-text, #1f2937);
		font: inherit;
		font-weight: 500;
		cursor: pointer;
	}

	.page-button.primary {
		border-color: var(--sfb-accent, #2563eb);
		background: var(--sfb-accent, #2563eb);
		color: #ffffff;
	}

	.page-button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.page-button:focus-visible {
		outline: 2px solid var(--sfb-accent, #2563eb);
		outline-offset: 1px;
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
