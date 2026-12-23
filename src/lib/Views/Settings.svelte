<script lang="ts">
	import { nanoid } from 'nanoid';
	import Checkbox from '#lib/Form/PropertyPanel/PropertyPanelUtilities/Checkbox.svelte';
	import { opts } from '#lib/Utils/store';
	import { LibraryPrefix } from '#lib/Utils/Utils';
	import SelectSlot from '#lib/Form/PropertyPanel/PropertyPanelUtilities/SelectSlot.svelte';
	import Label from '#lib/Form/PropertyPanel/PropertyPanelUtilities/Label.svelte';
	import { Theme, ThemeMap, type ThemeType } from '#lib/Utils/Misc/Theme';
	import { DEFAULT_TOAST_DURATION } from '#lib/toast';
	let fontSize = '22px';

	let selectedTheme: ThemeType = $opts.theme ?? 'Default';
	$: toastEnabled = $opts.toastOptions?.enabled !== false;
	$: toastDuration = $opts.toastOptions?.duration ?? DEFAULT_TOAST_DURATION;

	function updateToastOptions(partial: { enabled?: boolean; duration?: number }) {
		opts.update((current) => ({
			...current,
			toastOptions: {
				enabled: current.toastOptions?.enabled ?? true,
				duration: current.toastOptions?.duration ?? DEFAULT_TOAST_DURATION,
				...current.toastOptions,
				...partial
			}
		}));
	}
</script>

<div>
	<Checkbox
		bind:value={$opts.enableTabs}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Enable Tabs"
	/>
	<Checkbox
		bind:value={$opts.confirmRemoveField}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Confirm Delete Field"
	/>
	<Checkbox
		bind:value={$opts.confirmRemoveTab}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Confirm Delete Tab"
	/>
	<Checkbox
		bind:value={$opts.editOnAdd}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Edit On Add "
	/>
	<Checkbox
		bind:value={$opts.allowHtmlLabels}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Allow HTML Labels"
	/>
	<Checkbox
		bind:value={$opts.showLabelStyle}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Show label Style"
	/>
	<Checkbox
		bind:value={$opts.showLabelMaxWidth}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Show Label Max Width"
	/>
	<Checkbox
		bind:value={$opts.disableDragNDropComponents}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label=" Disable Drag & Drop Components from the Stage"
	/>
	<Checkbox
		bind:value={$opts.disableDragNDropComponentSelection}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Disable Drag & Drop Components from Component Selection"
	/>
	<Checkbox
		bind:value={$opts.disableDragNDropTabs}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Disable Drag & Drop Tabs"
	/>
	<Checkbox
		value={toastEnabled}
		onChange={(value: boolean) => updateToastOptions({ enabled: value })}
		id={`${LibraryPrefix}-settings-${nanoid(10)}`}
		{fontSize}
		label="Show Toast Notifications"
	/>
	<SelectSlot>
		{@const durationID = `${LibraryPrefix}-toast-duration-${nanoid(10)}`}
		<Label forName={durationID} label="Toast Duration (ms, 0 = keep open)" />
		<input
			id={durationID}
			type="number"
			min="0"
			step="500"
			style:width={'200px'}
			disabled={!toastEnabled}
			value={toastDuration}
			on:change={(event) =>
				updateToastOptions({
					duration: Math.max(0, Number((event.currentTarget as HTMLInputElement).value) || 0)
				})}
		/>
	</SelectSlot>

	<SelectSlot>
		{@const selectID = `${LibraryPrefix}-theme-${nanoid(10)}`}
		<Label forName={selectID} label="Theme" />
		<select
			style:width={'200px'}
			id={selectID}
			bind:value={selectedTheme}
			on:change={() => {
				if (selectedTheme) {
					$opts.styling = ThemeMap[selectedTheme];
				}
			}}
		>
			{#each Theme as theme}
				<option value={theme}>{theme}</option>
			{/each}
		</select>
	</SelectSlot>
</div>

<style>
	div {
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		color: var(--sfb-text, #1f2937);
	}
</style>
