<script lang="ts">
	import type { BuilderOptions, FormDefinition } from '#lib/Utils/types';
	import {
		opts,
		componentSelectionPoppedOut,
		view,
		showPropertyPanel,
		propertyField,
		optionsProcessorStore,
		mainDefinition,
		formMounted,
		numFormsMounted,
		allFormsMounted,
		componentInstances,
		allFields,
		reloadConditions,
		conditionManager,
		selectedField,
		mobilePanel,
		tabPropertiesOpen
	} from '#lib/Utils/store';
	import ComponentSelection from '#lib/ComponentSelection/ComponentSelection.svelte';
	import DragImage from '#lib/Utils/MiscComponents/DragImage.svelte';
	import Settings from '#lib/Views/Settings.svelte';
	import Header from '#lib/Views/Header.svelte';
	import TabHeader from '#lib/Tabs/TabHeader.svelte';
	import { OptionsProcessor } from '#lib/lib/OptionsProcessor';
	import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import Tools from '#lib/Tools/Tools.svelte';
	import ComponentPropertyPanel from '#lib/Form/PropertyPanel/PropertyPanel.svelte';
	import Loader from '#lib/Utils/MiscComponents/Loader.svelte';
	import { RenderManager } from '#lib/lib/RenderManager';
	import { CScope, scrollTo } from '#lib/Utils/Utils';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import { Toaster, toast } from '#lib/toast';
	import 'balloon-css/balloon.min.css';
	import 'pretty-checkbox/dist/pretty-checkbox.min.css';
	import { RenderAPI } from '#lib/lib/API/RenderAPI';
	import DisplayContentsWrapper from '#lib/Utils/MiscComponents/DisplayContentsWrapper.svelte';
	import Form from '#lib/Views/Form.svelte';
	import PinnedComponentSelection from '#lib/ComponentSelection/PinnedComponentSelection.svelte';
	import ConditionsView from '#lib/Views/Conditions.svelte';
	import { ConditionManager } from '#lib/lib/ConditionManager';
	import cloneDeep from 'lodash.clonedeep';
	$numFormsMounted = 0;

	export let options: Partial<BuilderOptions>;
	OptionsProcessor.loadDefaults(options as BuilderOptions);

	export const builderAPI = BuilderAPI;
	export const renderAPI = RenderAPI;

	$optionsProcessorStore = new OptionsProcessor($opts);

	$: if ($opts.toastOptions) {
		toast.configure($opts.toastOptions);
	}

	$: {
		if ($opts.builderAPIEvents?.onViewChanged) {
			$opts.builderAPIEvents?.onViewChanged?.call(undefined, $view);
		}
	}

	let showTools = false;
	$: showToolsIcon = !$opts.disabledViews?.tools && ($view == 'build' || $view == 'preview');

	$: {
		const definedFields = Array.isArray($mainDefinition)
			? $mainDefinition.flatMap((definition) =>
					definition.rows.flatMap((row) => row.fields)
				)
			: [];
		const definedFieldIds = new Set(
			definedFields
				.map((field) => field.htmlAttributes?.id)
				.filter((id): id is string => Boolean(id))
		);

		$componentInstances = Object.fromEntries(
			Object.entries($componentInstances).filter(
				([id, instance]) =>
					instance != null && definedFieldIds.has(id) //Remove null items and fields no longer in the definition
			)
		);

		//Keep the field list in sync with the fields that have mounted components
		$allFields = definedFields.filter(
			(field) => $componentInstances[field.htmlAttributes?.id ?? ''] != undefined
		);
	}

	let conditionLoaded = false;
	$: {
		if ($allFormsMounted && (!conditionLoaded || $reloadConditions)) {
			InitConditions();
		}
	}

	function InitConditions() {
		$conditionManager = new ConditionManager();
		$conditionManager.initFields();
		conditionLoaded = true;
		$reloadConditions = false;
	}

	let tmpDefinition: FormDefinition[] = [];

	$: activeTabID = Array.isArray($mainDefinition)
		? $mainDefinition.find((item) => item.tab?.tabOrder == $opts.activeTabOrderValue)?.tab?.id
		: undefined;
	$: canMoveUp = activeTabID && $selectedField
		? DefinitionManager.canMoveField(activeTabID, $selectedField, -1)
		: false;
	$: canMoveDown = activeTabID && $selectedField
		? DefinitionManager.canMoveField(activeTabID, $selectedField, 1)
		: false;

	function closeMobileSheets() {
		if ($mobilePanel === 'add') {
			$mobilePanel = null;
		}
	}

	function openAddPanel() {
		$showPropertyPanel = false;
		$mobilePanel = 'add';
	}

	function openEditPanel() {
		if (!$selectedField) {
			return;
		}
		$propertyField = $selectedField;
		$showPropertyPanel = true;
		$mobilePanel = 'edit';
	}

	function closePropertyPanel() {
		$showPropertyPanel = false;
		if ($mobilePanel === 'edit') {
			$mobilePanel = null;
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') {
			return;
		}
		if ($showPropertyPanel) {
			closePropertyPanel();
		} else if ($mobilePanel) {
			$mobilePanel = null;
		} else if (showTools) {
			showTools = false;
		}
	}

	function moveSelected(direction: -1 | 1) {
		if (!activeTabID || !$selectedField) {
			return;
		}
		if (DefinitionManager.moveFieldByDirection(activeTabID, $selectedField, direction)) {
			selectedField.set($selectedField);
			scrollTo($selectedField);
			toast.success(direction === -1 ? 'Field moved up' : 'Field moved down');
		}
	}

	async function duplicateSelected() {
		if (!activeTabID || !$selectedField) {
			return;
		}
		const newField = await DefinitionManager.copyField(activeTabID, $selectedField);
		if (newField) {
			selectedField.set(newField);
			scrollTo(newField);
			toast.success('Field duplicated');
		}
	}

	function deleteSelected() {
		if (!activeTabID || !$selectedField) {
			return;
		}
		if ($opts.confirmRemoveField && !confirm('Are you sure you want to delete this field?')) {
			return;
		}
		DefinitionManager.deleteField(activeTabID, $selectedField, false);
		toast.success('Field deleted');
	}

	function resetBuildPanels() {
		$showPropertyPanel = false;
		$mobilePanel = null;
		$tabPropertiesOpen = false;
		selectedField.set(null);
	}
</script>

<svelte:window on:keydown={handleKeydown} />

{#if !$formMounted}
	<Loader />
{/if}

<div
	class={CScope('root')}
	style="
	--svelte-fb-root-color:{$opts.styling?.root?.css?.color ?? 'unset'};
	--svelte-fb-root-background-color: {$opts.styling?.root?.css?.backgroundColor ?? 'unset'};

	--svelte-fb-root-tool-button-background-color: {$opts.styling?.root?.toolButtonBackgroundColor ??
		'#fafbfc'};
	--svelte-fb-root-tool-button-color: {$opts.styling?.root?.toolButtonColor ?? '#24292e'};
	--svelte-fb-root-tool-button-hover-background-color: {$opts.styling?.root
		?.toolButtonHoverBackgroundColor ?? '#f3f4f6'};


	--svelte-fb-root-dropdown-background-color: {$opts.styling?.root?.cssDropDownMenu
		?.backgroundColor ?? '#f6f6f6'};
	
	--svelte-fb-active-tab-color:{$opts.styling?.tab?.activeTabColor ?? '#fff'};
	--svelte-fb-active-tab-background-color:{$opts.styling?.tab?.activeTabBackgroundColor ?? '#eaeff0'};

	--svelte-fb-component-selection-hover-background-color:{$opts.styling?.componentSelection
		?.componentItemHoverBackgroundColor ?? 'unset'};
	"
	style:color={$opts.styling?.root?.css?.color ?? 'unset'}
	style:background={$opts.styling?.root?.css?.background ?? 'unset'}
	style:background-color={$opts.styling?.root?.css?.backgroundColor ?? 'unset'}
	style:display={$formMounted ? 'block' : 'none'}
>
	{#if $view == 'build' || $view == 'preview' || $view == 'settings' || $view == 'conditions'}
		<div class="svelte-fb-main-header">
			<Header
				selectedValue={$view}
				links={[
					{
						text: 'Build',
						value: 'build',
						onClick: () => {
							$view = 'build';
							//Restore definition if coming from past Preview
							if (tmpDefinition.length > 0) {
								$optionsProcessorStore.ReLoadDefinition({
									formDefinition: tmpDefinition,
									conditions: $conditionManager.conditions
								});
								tmpDefinition = [];
							}
						}
					},
					{
						text: 'Conditions',
						value: 'conditions',
						onClick: () => {
							$view = 'conditions';
							resetBuildPanels();
							showTools = false;
						},
						hidden: $opts.disabledViews?.conditions
					},
					{
						text: 'Settings',
						value: 'settings',
						onClick: () => {
							$view = 'settings';
							resetBuildPanels();
							showTools = false;
						},
						hidden: $opts.disabledViews?.settings
					},
					{
						text: 'Preview',
						value: 'preview',
						onClick: () => {
							$view = 'preview';
							resetBuildPanels();

							//Save Definition for future restore going back to Build
							tmpDefinition = cloneDeep($mainDefinition);

							RenderManager.applyDefaultValues();
							InitConditions();
						},
						hidden: $opts.disabledViews?.render
					}
				]}
			>
				<span title="Tools" style:display={!showToolsIcon ? 'none' : ''}>
					<button
						type="button"
						aria-label="Toggle tools"
						on:click={() => (showTools = !showTools)}
						style="background: transparent; border: 0; padding: 0; cursor: pointer;"
					>
						<Icon type="Tools" size="20px" />
					</button>
				</span>
			</Header>
			{#if showTools}
				<Tools />
			{/if}
		</div>
	{/if}

	{#await $optionsProcessorStore.init() then}
		{#if $opts.enableTabs == true}
			<TabHeader />
		{/if}

		<!-- Tab Content/Form Content Wrapper -->
		<DisplayContentsWrapper showIf={$view != 'settings'}>
			<div class:svelte-fb-build-layout={$view == 'build'}>
				{#each $mainDefinition as formDefinition}
					<DisplayContentsWrapper
						showIf={$opts.activeTabOrderValue == formDefinition.tab?.tabOrder}
					>
						<Form definition={formDefinition} />
					</DisplayContentsWrapper>
				{/each}

				{#if $view == 'build'}
					<div class="svelte-fb-palette-panel">
						<PinnedComponentSelection />
					</div>
				{/if}
			</div>
		</DisplayContentsWrapper>

		{#if $view == 'build'}
			{#if $componentSelectionPoppedOut}
				<div class="svelte-fb-popped-palette">
					<ComponentSelection />
				</div>
			{/if}

			{#if $showPropertyPanel && $mobilePanel === 'edit'}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class="svelte-fb-property-backdrop" on:click={closePropertyPanel}></div>
			{/if}

			{#if $showPropertyPanel}
				{#key $propertyField}
					<ComponentPropertyPanel />
				{/key}
			{/if}

			{#if $mobilePanel === 'add'}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div class="svelte-fb-sheet-backdrop" on:click={closeMobileSheets}>
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<section
						class="svelte-fb-mobile-sheet"
						role="dialog"
						aria-modal="true"
						aria-label="Add field"
						on:click|stopPropagation
					>
						<div class="svelte-fb-sheet-header">
							<h2>Add field</h2>
							<button type="button" class="svelte-fb-sheet-close" on:click={closeMobileSheets}>Close</button>
						</div>
						<div class="svelte-fb-sheet-body">
							<ComponentSelection sheet={true} />
						</div>
					</section>
				</div>
			{/if}

			<!-- Miscellaneous Hidden -->
			<div>
				<DragImage />
			</div>
		{/if}
	{/await}

	<DisplayContentsWrapper showIf={$view == 'settings'}>
		<Settings />
	</DisplayContentsWrapper>

	{#if $allFormsMounted}
		<DisplayContentsWrapper showIf={$view == 'conditions'}>
			<ConditionsView />
		</DisplayContentsWrapper>
	{/if}

	{#if $formMounted && $view == 'build'}
		<div class="svelte-fb-mobile-dock" aria-label="Field builder actions">
			{#if $selectedField}
				<div class="svelte-fb-mobile-selected">
					<span class="svelte-fb-mobile-selected-label">
						{$selectedField.labelAttributes?.label || $selectedField.componentName}
					</span>
					<div class="svelte-fb-mobile-actions">
						<button
							type="button"
							disabled={!canMoveUp}
							aria-label="Move field up"
							on:click={() => moveSelected(-1)}>Up</button
						>
						<button
							type="button"
							disabled={!canMoveDown}
							aria-label="Move field down"
							on:click={() => moveSelected(1)}>Down</button
						>
						<button
							type="button"
							aria-label="Duplicate field"
							on:click={duplicateSelected}>Duplicate</button
						>
						<button
							type="button"
							class="danger"
							aria-label="Delete field"
							on:click={deleteSelected}>Delete</button
						>
					</div>
				</div>
			{/if}
			<div class="svelte-fb-mobile-primary">
				<button type="button" class="primary" on:click={openAddPanel}>Add field</button>
				<button type="button" disabled={!$selectedField} on:click={openEditPanel}>Edit field</button>
			</div>
		</div>
	{/if}

	{#if $opts.toastOptions?.enabled !== false}
		<Toaster
			position={$opts.toastOptions?.position ?? 'bottom-center'}
			richColors={$opts.toastOptions?.richColors ?? true}
			closeButton={$opts.toastOptions?.closeButton ?? true}
		/>
	{/if}
</div>

<style>
	.svelte-fb-root {
		color: var(--svelte-fb-root-color, #1f2937);
		background-color: var(--svelte-fb-root-background-color, #ffffff);
		font-family:
			-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans',
			'Helvetica Neue', sans-serif;
		font-size: 14px;
		line-height: 1.45;
	}

	.svelte-fb-root :global(*) {
		color-scheme: normal;
	}

	.svelte-fb-root :global(.isDraggingTab) {
		border: 1px dashed #2563eb !important;
		border-radius: 6px !important;
		padding-left: 25px !important;
		padding-right: 25px !important;
	}

	.svelte-fb-root :global(.isDraggingTab > span) {
		border: none !important;
	}

	.svelte-fb-root :global(.required::after) {
		content: ' *';
		color: #dc2626;
	}

	.svelte-fb-root :global(.tool-button) {
		min-height: 36px;
		box-sizing: border-box;
		border-radius: 7px;
		border: 1px solid #cbd5e1;
		color: var(--svelte-fb-root-tool-button-color, #1f2937);
		background-color: var(--svelte-fb-root-tool-button-background-color, #ffffff);
		font-family: inherit;
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		padding: 7px 12px;
		white-space: nowrap;
		user-select: none;
		cursor: pointer;
		text-decoration: none;
	}

	.svelte-fb-root :global(.tool-button:hover) {
		background-color: var(--svelte-fb-root-tool-button-hover-background-color, #f1f5f9);
		border-color: #94a3b8;
	}

	.svelte-fb-root :global(.tool-button:focus-visible) {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.svelte-fb-root :global(.border) {
		border: 1px solid #e2e8f0;
	}

	.svelte-fb-build-layout {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 8px 16px 24px;
	}

	.svelte-fb-palette-panel {
		flex: 0 0 236px;
		width: 236px;
	}

	.svelte-fb-palette-panel > :global(div) {
		display: flex;
	}

	.svelte-fb-palette-panel :global(.main) {
		width: 100%;
		box-sizing: border-box;
	}

	.svelte-fb-main-header {
		border-bottom: 1px solid #e2e8f0;
	}

	.svelte-fb-sheet-backdrop,
	.svelte-fb-property-backdrop,
	.svelte-fb-mobile-dock {
		display: none;
	}

	.svelte-fb-mobile-sheet {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-height: 84vh;
		background: #ffffff;
		border-radius: 16px 16px 0 0;
		box-shadow: 0 -12px 32px rgba(15, 23, 42, 0.24);
		overflow: hidden;
	}

	.svelte-fb-sheet-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 16px;
		border-bottom: 1px solid #e2e8f0;
	}

	.svelte-fb-sheet-header h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}

	.svelte-fb-sheet-close {
		min-height: 40px;
		padding: 6px 12px;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		background: #ffffff;
		color: #1f2937;
		font: inherit;
		font-weight: 500;
		cursor: pointer;
	}

	.svelte-fb-sheet-body {
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 10px 10px calc(18px + env(safe-area-inset-bottom));
	}

	@media (max-width: 900px) {
		.svelte-fb-root {
			padding-bottom: 132px;
		}

		.svelte-fb-build-layout {
			display: block;
			padding: 8px 10px 16px;
		}

		.svelte-fb-palette-panel {
			display: none;
		}

		.svelte-fb-root :global(.tool-button) {
			min-height: 44px;
		}

		.svelte-fb-mobile-dock {
			display: flex;
			flex-direction: column;
			gap: 6px;
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			z-index: 100;
			box-sizing: border-box;
			padding: 8px 10px calc(8px + env(safe-area-inset-bottom));
			background: #ffffff;
			border-top: 1px solid #d7dde5;
			box-shadow: 0 -4px 18px rgba(15, 23, 42, 0.12);
		}

		.svelte-fb-mobile-selected {
			display: flex;
			align-items: center;
			gap: 6px;
		}

		.svelte-fb-mobile-selected-label {
			flex: 1;
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			font-size: 12px;
			font-weight: 600;
			color: #475569;
		}

		.svelte-fb-mobile-actions {
			display: flex;
			gap: 4px;
			flex: 0 0 auto;
		}

		.svelte-fb-mobile-actions button,
		.svelte-fb-mobile-primary button {
			min-height: 36px;
			padding: 5px 9px;
			border: 1px solid #cbd5e1;
			border-radius: 8px;
			background: #ffffff;
			color: #1f2937;
			font: inherit;
			font-size: 12px;
			font-weight: 500;
			cursor: pointer;
		}

		.svelte-fb-mobile-actions button:disabled,
		.svelte-fb-mobile-primary button:disabled {
			opacity: 0.4;
			cursor: not-allowed;
		}

		.svelte-fb-mobile-actions button.danger {
			color: #b91c1c;
		}

		.svelte-fb-mobile-primary {
			display: flex;
			gap: 8px;
		}

		.svelte-fb-mobile-primary button {
			flex: 1;
			min-height: 44px;
			font-size: 14px;
			font-weight: 600;
		}

		.svelte-fb-mobile-primary button.primary {
			background: #2563eb;
			border-color: #2563eb;
			color: #ffffff;
		}

		.svelte-fb-mobile-actions button:focus-visible,
		.svelte-fb-mobile-primary button:focus-visible,
		.svelte-fb-sheet-close:focus-visible {
			outline: 2px solid #2563eb;
			outline-offset: 1px;
		}

		.svelte-fb-sheet-backdrop {
			display: flex;
			align-items: flex-end;
			justify-content: center;
			position: fixed;
			inset: 0;
			z-index: 110;
			background: rgba(15, 23, 42, 0.4);
		}

		.svelte-fb-property-backdrop {
			display: block;
			position: fixed;
			inset: 0;
			z-index: 120;
			background: rgba(15, 23, 42, 0.35);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.svelte-fb-root :global(*) {
			scroll-behavior: auto;
		}
	}
</style>
