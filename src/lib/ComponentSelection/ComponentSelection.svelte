<script lang="ts">
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import {
		componentSelectionStyle,
		componentSelectionPoppedOut,
		opts,
		setComponentSelectionCategory,
		selectedField,
		mobilePanel
	} from '#lib/Utils/store';
	import {
		FormComponents,
		type ComponentOptions,
		type Field,
		type FieldPreset,
		type FormComponentsType
	} from '#lib/Utils/types';
	import { getFieldPresets } from '#lib/lib/FieldPresets';
	import cloneDeep from 'lodash.clonedeep';
	import { afterUpdate, onMount } from 'svelte';
	import { DragNDrop } from '#lib/Form/DragNDrop/DragNDrop';
	import { TabManager } from '#lib/Tabs/TabManager';
	import { dragElement } from '#lib/ComponentSelection/DragNDropComponentSelection';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { QuickMenuUtils } from '#lib/Form/QuickMenu/QuickMenuUtils';

	import { GetComponentSelectionMetaData } from '#lib/lib/DefaultAttributeMap';
	import { get } from 'svelte/store';
	import DropdownMenu from '#lib/Utils/MiscComponents/DropdownMenu.svelte';
	import { scrollTo } from '#lib/Utils/Utils';
	import { toast } from '#lib/toast';

	export let sheet = false;

	let main: HTMLDivElement = {} as HTMLDivElement;
	let dragHandle: HTMLDivElement = {} as HTMLDivElement;
	const storage_lastSelectedCategory = 'lastSelectedCategory';
	const storage_starredComponents: string = 'starredComponents';
	const storage_componentSelectionMinimized = 'componentSelectionMinimized';

	function readStorage(key: string): string | null {
		if (typeof localStorage === 'undefined') {
			return null;
		}
		return localStorage.getItem(key);
	}

	function writeStorage(key: string, value: string) {
		if (typeof localStorage === 'undefined') {
			return;
		}
		localStorage.setItem(key, value);
	}

	let isMinimized = !sheet && readStorage(storage_componentSelectionMinimized) === 'true';

	async function insertComponent(componentOptions: ComponentOptions) {
		const activeTab = TabManager.getActiveTabDefinition();
		const tabID = activeTab?.tab?.id;
		if (!tabID) {
			return;
		}

		let addedField: Field | undefined;

		if (componentOptions.fieldGroup) {
			const fields = await DefinitionManager.addFieldGroupToTab(tabID, componentOptions.fieldGroup);
			addedField = fields[0];
		} else {
			let rowIndex: number | undefined;
			let fieldIndex: number | undefined;
			const selected = get(selectedField);
			if (selected?.htmlAttributes?.id) {
				const selectedInfo = DefinitionManager.getFieldInfo({ id: selected.htmlAttributes.id });
				if (selectedInfo?.tab?.id === tabID) {
					const position = DefinitionManager.getFieldPosition(tabID, selected);
					if (position) {
						rowIndex = position.row;
						fieldIndex = position.field + 1;
					}
				}
			}

			addedField = await DefinitionManager.addFieldToTab(
				tabID,
				{ componentName: componentOptions.componentName } as Field,
				rowIndex,
				fieldIndex
			);
		}

		if (addedField) {
			selectedField.set(addedField);
			if ($opts.editOnAdd) {
				QuickMenuUtils.editField(addedField);
			}
			scrollTo(addedField);
			toast.success(`${componentOptions.componentName} added`);
		}

		if (get(mobilePanel) === 'add') {
			mobilePanel.set(null);
		}
	}

	async function insertPreset(preset: FieldPreset) {
		const activeTab = TabManager.getActiveTabDefinition();
		const tabID = activeTab?.tab?.id;
		if (!tabID) {
			return;
		}

		const fieldGroup = preset.rows.map((row) => ({
			fields: row.map((field) => cloneDeep(field) as Field)
		}));
		const fields = await DefinitionManager.addFieldGroupToTab(tabID, fieldGroup);
		const addedField = fields[0];
		if (addedField) {
			selectedField.set(addedField);
			if ($opts.editOnAdd) {
				QuickMenuUtils.editField(addedField);
			}
			scrollTo(addedField);
			toast.success(`${preset.label} preset added`);
		}

		if (get(mobilePanel) === 'add') {
			mobilePanel.set(null);
		}
	}

	//Get list of all categories
	let componentCategories: string[] = [];
	let starredComponentNames = getStarredComponents();
	let fieldPresets: FieldPreset[] = [];
	let filteredPresets: FieldPreset[] = [];
	let selectedPreset: FieldPreset | null = null;

	function appendCategories(categories: string[] | undefined) {
		if (categories) {
			const nextCategories = [...componentCategories];
			categories.forEach((category) => {
				if (
					category &&
					!nextCategories.includes(category) &&
					!$opts.disableCategories?.includes(category)
				) {
					nextCategories.push(category);
				}
			});
			componentCategories = nextCategories;
		}
	}

	function filterCategories(category: string) {
		return allComponentList.filter((x) => x.categories && x.categories.includes(category));
	}

	function filterByKeyword(keyword: string) {
		keyword = keyword.toLowerCase();

		return allComponentList.filter(
			(x) =>
				(x.keywords && x.keywords.some((y) => y.toLowerCase().includes(keyword))) ||
				x.componentName.toLowerCase().includes(keyword.toLowerCase())
		);
	}

	let allComponentList: ComponentOptions[] = [];
	onMount(() => {
		if (!sheet) {
			dragElement(main, dragHandle, $componentSelectionStyle);

			if ($componentSelectionPoppedOut || $opts.componentSelectionOptions?.defaultPoppedOut) {
				main.style.position = 'fixed';
				main.style.top = $componentSelectionStyle.top;
				setLeftBoundary();

				if ($opts.componentSelectionOptions?.defaultPoppedOutStyle) {
					Object.assign(main.style, $opts.componentSelectionOptions?.defaultPoppedOutStyle);
				}
			} else {
				restorePosition();
			}
		}

		//Get Component data (filter out disabled ones)
		for (const componentName of GetInitialComponentList()) {
			const metaData = GetComponentSelectionMetaData(componentName);
			appendCategories(metaData.categories);

			allComponentList = [...allComponentList, { componentName: componentName, ...metaData }];
		}

		//User defined components or overrides
		if ($opts.componentOptions) {
			for (const item of $opts.componentOptions.filter(
				(x) => x.customImport && !allComponentList.some((y) => y.componentName == x.componentName)
			)) {
				const metaData = GetComponentSelectionMetaData(item.componentName as FormComponentsType);
				appendCategories(metaData.categories);

				allComponentList = [...allComponentList, { ...item, ...metaData }];
			}
		}

		fieldPresets = getFieldPresets($opts.fieldPresets ?? []);

		//Restore last used category
		selectedComponentFilter = readStorage(storage_lastSelectedCategory) ?? 'all';
		onFilterComponents();
	});

	function GetInitialComponentList() {
		let components = FormComponents.filter((x) => !$opts.disableComponents?.includes(x));

		return components;
	}

	function restorePosition() {
		if (sheet || !main?.getBoundingClientRect) {
			return;
		}
		//Store initial pinned position
		$componentSelectionStyle.top = main.getBoundingClientRect().top + 'px';
		$componentSelectionStyle.left =
			window.innerWidth - 10 - parseInt(getComputedStyle(main).width, 10) + 'px';
		$componentSelectionStyle.width = getComputedStyle(main).width;
	}

	function getStarredComponents(): string[] {
		try {
			return JSON.parse(readStorage(storage_starredComponents) ?? '[]') ?? [];
		} catch {
			return [];
		}
	}

	function addStarredComonent() {
		if (!starredComponentName) {
			return;
		}

		const current = getStarredComponents();
		if (!current.includes(starredComponentName)) {
			current.push(starredComponentName);
			writeStorage(storage_starredComponents, JSON.stringify(current));
			onFilterComponents();
			starredComponentName = '';
			updateStarredList();
		}
	}

	function removeStarredComonent() {
		if (!starredComponentName) {
			return;
		}

		const current = getStarredComponents();
		if (current.includes(starredComponentName)) {
			writeStorage(
				storage_starredComponents,
				JSON.stringify(current.filter((x) => x != starredComponentName))
			);
			onFilterComponents();
			starredComponentName = '';
			updateStarredList();
		}
	}

	function updateStarredList() {
		starredComponentNames = getStarredComponents();
	}

	function setLeftBoundary() {
		if (sheet || !main?.getBoundingClientRect) {
			return;
		}
		main.style.left = window.innerWidth - parseInt(getComputedStyle(main).width, 10) - 40 + 'px';
	}

	let filteredComponents = allComponentList;

	let selectedComponentFilter: string = 'all';
	function onFilterComponents() {
		selectedPreset = null;
		filteredPresets = [];

		if (selectedComponentFilter == 'all') {
			filteredComponents = allComponentList;
			sortFilteredComponents();
		} else if (selectedComponentFilter == 'starred') {
			filteredComponents = [];
			for (const name of getStarredComponents()) {
				filteredComponents = [
					...filteredComponents,
					allComponentList.filter((x) => x.componentName == name)[0]
				];
			}
		} else if (selectedComponentFilter == 'presets') {
			filteredComponents = [];
			filteredPresets = fieldPresets;
		} else if (selectedComponentFilter.startsWith('preset:')) {
			selectedPreset =
				fieldPresets.find((preset) => `preset:${preset.id}` === selectedComponentFilter) ?? null;
			filteredPresets = selectedPreset ? [selectedPreset] : [];
			filteredComponents = [];
		} else {
			filteredComponents = filterCategories(selectedComponentFilter);
			sortFilteredComponents();
		}

		writeStorage(storage_lastSelectedCategory, selectedComponentFilter);
	}

	function sortFilteredComponents() {
		filteredComponents = filteredComponents.sort((a, b) => {
			if (a.componentName > b.componentName) {
				return 1;
			} else if (b.componentName > a.componentName) {
				return -1;
			}

			return 0;
		});
	}

	let toggleKeywordSearch = true;
	let keywordSearchTerm: string = '';
	function onKeywordSearch() {
		if (!keywordSearchTerm) {
			onFilterComponents();
		} else {
			filteredComponents = filterByKeyword(keywordSearchTerm);
			const keyword = keywordSearchTerm.toLowerCase();
			filteredPresets = fieldPresets.filter(
				(preset) =>
					preset.label.toLowerCase().includes(keyword) ||
					preset.description?.toLowerCase().includes(keyword) ||
					preset.keywords?.some((item) => item.toLowerCase().includes(keyword))
			);
			selectedPreset = null;
		}
	}

	let starredComponentName: string;

	$: nonStarredComponents = allComponentList
		.map((x) => x.componentName)
		.filter((x) => !getStarredComponents().includes(x))
		.sort();

	let menuOpen = false;
	let isShrunk = false;

	let specialCategories = ['starred', 'Common'];
	let menuItemSize = '20';

	//Enforce the component selection can't go beyone the right end of the window
	function checkBoundary() {
		if (sheet || !main?.getBoundingClientRect) {
			return;
		}
		const rect = main.getBoundingClientRect();
		if (rect.x + rect.width > window.innerWidth) {
			setLeftBoundary();
		}
	}
	afterUpdate(() => {
		checkBoundary();
	});

	function setMinimized(value: boolean) {
		isMinimized = value;
		writeStorage(storage_componentSelectionMinimized, JSON.stringify(value));
		menuOpen = false;
		checkBoundary();
	}

	//Programatically set category
	$: {
		if ($setComponentSelectionCategory) {
			selectedComponentFilter = $setComponentSelectionCategory;
			onFilterComponents();
		}
	}
</script>

<div
	class={sheet ? 'main sheet' : 'main'}
	bind:this={main}
	style:border={isMinimized
		? $opts.styling?.componentSelection?.minimizedBorder
		: $opts.styling?.componentSelection?.css?.border}
	style:min-height={$opts.styling?.componentSelection?.css?.minHeight}
	style:max-height={$opts.styling?.componentSelection?.css?.maxHeight}
	style:background={$opts.styling?.componentSelection?.css?.background}
>
	<div class="header-controls">
		{#if !isShrunk}
			<select
				bind:value={selectedComponentFilter}
				on:change={onFilterComponents}
				aria-label="Field categories"
				title="Categories"
				style="width:100%"
				style:display={isMinimized ? 'none' : 'block'}
			>
				<option value="Common">Common</option>
				<option value="starred">Starred</option>
				<option value="all">All fields</option>
				{#if fieldPresets.length}
					<optgroup label="Presets">
						<option value="presets">All presets</option>
						{#each fieldPresets as preset}
							<option value={`preset:${preset.id}`}>{preset.label}</option>
						{/each}
					</optgroup>
				{/if}

					{#each [...componentCategories].sort() as category}
					{#if !specialCategories.includes(category)}
						<option value={category}>{category}</option>
					{/if}
				{/each}
			</select>
		{/if}

		<div class="menuContainer">
			{#if isMinimized}
				<button
					type="button"
					class="icon-button"
					title="Expand palette"
					aria-label="Expand palette"
					on:click={() => setMinimized(false)}
				>
					<Icon type="Maximize" size={menuItemSize} />
				</button>
			{:else}
				<DropdownMenu bind:menuOpen showRight={$componentSelectionPoppedOut ? '' : '0px'}>
					<div class="menuItems">
						<button
							type="button"
							class="icon-button"
							title={$componentSelectionPoppedOut ? 'Pin palette' : 'Pop out palette'}
							aria-label={$componentSelectionPoppedOut ? 'Pin palette' : 'Pop out palette'}
							on:click={() => ($componentSelectionPoppedOut = !$componentSelectionPoppedOut)}
						>
							<Icon type={$componentSelectionPoppedOut ? 'Popin' : 'Popout'} size={menuItemSize} />
						</button>

						<button
							type="button"
							class="icon-button"
							title="Minimize palette"
							aria-label="Minimize palette"
							on:click={() => {
								$componentSelectionPoppedOut = true;
								setMinimized(true);
							}}
						>
							<Icon type="Minimize" size={menuItemSize} />
						</button>

						<button
							type="button"
							class="icon-button"
							title={isShrunk ? 'Expand palette' : 'Collapse palette'}
							aria-label={isShrunk ? 'Expand palette' : 'Collapse palette'}
							on:click={() => {
								isShrunk = !isShrunk;
								menuOpen = false;
							}}
						>
							<Icon type={isShrunk ? 'ArrowRight' : 'ArrowLeft'} size={menuItemSize} />
						</button>
					</div>
				</DropdownMenu>
			{/if}
		</div>

		{#if $componentSelectionPoppedOut && !sheet}
			<div class="drag-handle" bind:this={dragHandle} title="Drag palette" aria-hidden="true">
				<Icon type="VerticalGrip" size="20" />
			</div>
		{/if}
	</div>

	{#if !isMinimized}
		{#if !isShrunk}
			<div class="header-controls">
				{#if toggleKeywordSearch || true}
					<input
						bind:value={keywordSearchTerm}
						on:input={onKeywordSearch}
						class="keywordsearch"
						type="search"
						aria-label="Filter fields by name or keyword"
						title="Filter by Name or Keyword"
						placeholder="Search fields..."
					/>
				{/if}
			</div>
		{/if}

		{#if selectedComponentFilter == 'starred' && !isShrunk}
			<div class="starred-controls">
				<select
					bind:value={starredComponentName}
					on:change={addStarredComonent}
					title="Star Components"
					aria-label="Add a starred field"
				>
					<option value="">Star a field…</option>

					{#each nonStarredComponents as item}
						<option value={item}>
							{item}
						</option>
					{/each}
				</select>

				<select
					bind:value={starredComponentName}
					on:change={removeStarredComonent}
					title="UnStar Components"
					aria-label="Remove a starred field"
				>
					<option value="">Unstar a field…</option>

					{#each starredComponentNames as item}
						<option value={item}>
							{item}
						</option>
					{/each}
				</select>
			</div>
		{/if}

		<div class="component-list">
			{#if filteredPresets.length}
				<div class="preset-list" aria-label="Field presets">
					{#each filteredPresets as preset}
						<button
							type="button"
							class="preset-selection"
							aria-label={`Add ${preset.label} preset`}
							on:click={() => insertPreset(preset)}
						>
							{#if preset.icon}<span class="preset-icon">{@html preset.icon}</span>{/if}
							<span class="preset-text">
								<strong>{preset.label}</strong>
								{#if preset.description && !isShrunk}<small>{preset.description}</small>{/if}
							</span>
						</button>
					{/each}
				</div>
			{/if}
			{#each filteredComponents as item}
				{#if item}
					<button
						type="button"
						class="component-selection"
						on:dragstart={(e) => DragNDrop.onComponentSelectionDragStart(e, item.componentName)}
						on:dragend={(e) => DragNDrop.onComponentSelectionDragEnd(e, item.componentName)}
						draggable={!sheet && !$opts.disableDragNDropComponentSelection}
						on:click={() => insertComponent(item)}
						title={item.componentName}
						aria-label={`Add ${item.componentName} field`}
					>
						<span class="drag-grip" aria-hidden="true">
							{#if !$opts.disableDragNDropComponentSelection && !sheet}
								<Icon type="VerticalGrip" />
							{/if}
						</span>

						{@html item.icon ?? ''}

						{#if !isShrunk}
							<span class="component-name">{item.componentName}</span>
						{/if}
					</button>
				{/if}
			{/each}
			{#if filteredComponents.filter(Boolean).length === 0 && filteredPresets.length === 0}
				<p class="empty-list">No fields match this search.</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.main {
		position: sticky;
		top: 0px;
		display: flex;
		flex-direction: column;
		border: 1px solid var(--sfb-border, #d7dde5);
		z-index: 9;
		background-color: var(--sfb-surface, #ffffff);
		overflow-y: auto;
		border-radius: 10px;
		color: var(--sfb-text, #1f2937);
		font-size: 14px;
	}

	.main.sheet {
		position: static;
		z-index: auto;
		border: 0 !important;
		border-radius: 0;
		overflow: visible;
		max-height: none !important;
		background: transparent !important;
	}

	.main.sheet .menuContainer,
	.main.sheet .drag-handle,
	.main.sheet .drag-grip {
		display: none;
	}

	.drag-handle {
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: grab;
		color: #64748b;
	}

	.header-controls {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px;
	}

	.starred-controls {
		display: flex;
		gap: 6px;
		padding: 0 6px 6px;
	}

	.starred-controls select {
		flex: 1;
		min-width: 0;
	}

	select,
	.keywordsearch {
		box-sizing: border-box;
		min-height: 36px;
		width: 100%;
		padding: 7px 9px;
		border: 1px solid var(--sfb-border, #cbd5e1);
		border-radius: 7px;
		background: var(--sfb-input-bg, #ffffff);
		color: var(--sfb-text, #1f2937);
		font: inherit;
	}

	select:focus-visible,
	.keywordsearch:focus-visible,
	.icon-button:focus-visible,
	.component-selection:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.icon-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--sfb-text-muted, #475569);
		cursor: pointer;
	}

	.icon-button:hover {
		background: var(--sfb-surface-alt, #f1f5f9);
	}

	.component-list {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 0 4px 8px;
	}

	.component-selection {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 40px;
		padding: 7px 8px;
		border: 0;
		border-radius: 7px;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.component-selection:hover {
		background-color: var(--svelte-fb-component-selection-hover-background-color, #eff6ff);
	}

	.preset-list {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin-bottom: 6px;
	}

	.preset-selection {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		width: 100%;
		padding: 8px;
		border: 1px solid var(--sfb-border, #dbe2ea);
		border-radius: 8px;
		background: var(--sfb-surface-alt, #f8fafc);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.preset-selection:hover {
		border-color: var(--sfb-accent, #2563eb);
		background: var(--sfb-accent-soft, #eff6ff);
	}

	.preset-selection:focus-visible {
		outline: 2px solid var(--sfb-accent, #2563eb);
		outline-offset: 1px;
	}

	.preset-icon {
		display: inline-flex;
		flex: 0 0 auto;
		margin-top: 2px;
	}

	.preset-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.preset-text small {
		color: var(--sfb-text-muted, #64748b);
		font-size: 12px;
		line-height: 1.3;
	}

	.drag-grip {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 14px;
		color: #94a3b8;
		flex: 0 0 auto;
	}

	.component-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.empty-list {
		margin: 8px 6px 16px;
		color: #64748b;
		font-size: 13px;
	}

	.menuContainer {
		margin-top: 1px;
		margin-right: 4px;
	}

	.menuItems {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	@media (max-width: 900px) {
		.component-selection {
			min-height: 44px;
		}

		select,
		.keywordsearch {
			min-height: 44px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		* {
			scroll-behavior: auto;
		}
	}
</style>
