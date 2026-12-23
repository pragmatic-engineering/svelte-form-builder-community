<script context="module" lang="ts">
	let dynamicTab: string;

	export function addAndSelectExternalTab(tab: string) {
		dynamicTab = tab;
	}
</script>

<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import { nanoid } from 'nanoid';

	import Header, { type HeaderLinks } from '#lib/Views/Header.svelte';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import { mainDefinition, mobilePanel, opts, propertyField, showPropertyPanel } from '#lib/Utils/store';
	import type { Field, ComponentImport } from '#lib/Utils/types';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import PropertyPanelLabel from '#lib/Form/PropertyPanel/PropertyPanelLabel.svelte';
	import PropertyPanelDataAttributes from '#lib/Form/PropertyPanel/PropertyPanelDataAttributes.svelte';
	import PropertyPanelHtmlAttribute from '#lib/Form/PropertyPanel/PropertyPanelHtmlAttributes.svelte';
	import { onDestroy, afterUpdate } from 'svelte';
	import DisplayContentsWrapper from '#lib/Utils/MiscComponents/DisplayContentsWrapper.svelte';
	import StyledSidePanel from '#lib/Utils/MiscComponents/StyledSidePanel.svelte';
	import PropertyPanelChoices from '#lib/Form/PropertyPanel/PropertyPanelChoices.svelte';
	import PropertyPanelTooltip from '#lib/Form/PropertyPanel/PropertyPanelTooltip.svelte';
	import ButtonSpecific from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/ButtonSpecific.svelte';
	import PropertyPanelChoiceCheckboxRadioSpecific from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/PropertyPanelChoiceCheckboxRadioSpecific.svelte';
	import TableSpecific from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/Table/TableSpecific.svelte';
	import TableColumnSpecific from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/Table/TableColumnSpecific.svelte';
	import PropertyPanelMatrixSpecific from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/PropertyPanelMatrixSpecific.svelte';

	let field: Field = $propertyField;
	let fieldComponent: ComponentImport;

	let tabNames: string[] = [];
	let propertyTabs: HeaderLinks[] = [];

	fieldComponent = DefinitionManager.getFieldComponent(field);

	let hasChoices = fieldComponent.componentOptions.hasChoices;
	let noTooltipProperties = fieldComponent.componentOptions.noTooltipProperties;
	let selectedLink = 'General';

	GatherDataAttributeTabs();

	function GatherDataAttributeTabs() {
		tabNames = ['General'];

		if (!noTooltipProperties) {
			tabNames.push('Help');
		}

		if (hasChoices) {
			tabNames.push('Choices');
		}

		if (field.componentName == 'Matrix') {
			tabNames.push('Matrix');
		}

		if (
			field.componentName == 'Checkbox Group' ||
			field.componentName == 'Radio Group' ||
			field.componentName == 'Matrix'
		) {
			tabNames.push('Style');
		}

		if (field.componentName == 'Table') {
			tabNames.push('Table');
		}

		if (field.dataAttributes) {
			field.dataAttributes.forEach((attribute) => {
				if (attribute.tab && !tabNames.includes(attribute.tab)) {
					tabNames.push(attribute.tab);
				}
			});
		}

		if (dynamicTab) {
			tabNames.push(dynamicTab);
			selectedLink = dynamicTab;
			dynamicTab = ''; //Clear out after using for the next instance
		}

		tabNames.forEach((name) => {
			propertyTabs.push({ text: name, value: name });
		});
	}

	const guid = nanoid(8);

	if ($opts.builderAPIEvents?.onComponentPropertiesOpened) {
		$opts.builderAPIEvents?.onComponentPropertiesOpened?.call(undefined, field);
	}

	onDestroy(() => {
		if ($opts.builderAPIEvents?.onComponentPropertiesClosed) {
			$opts.builderAPIEvents?.onComponentPropertiesClosed?.call(undefined, field);
		}
	});

	afterUpdate(() => {
		$mainDefinition = $mainDefinition;
	});

	function closePanel() {
		showPropertyPanel.set(false);
		if ($mobilePanel === 'edit') {
			mobilePanel.set(null);
		}
	}
</script>

{#if $showPropertyPanel}
	<StyledSidePanel>
		<div
			class="propertyPanel"
							in:fly|global={{ x: 32, duration: 180 }}
				out:fade|global={{ duration: 120 }}
		>
			<div
				class="propertyPanelHeader"
				style:background={$opts.styling?.propertyPanel?.propertyPanelHeaderBackground}
			>
				<span
					>{@html fieldComponent.componentOptions.icon ?? ''}
					{fieldComponent && fieldComponent.componentOptions.componentName} Properties</span
				>
				<button
					type="button"
					class="property-close-button"
					aria-label="Close properties"
					title="Close properties"
					on:click={closePanel}
				>
					<Icon type="Close" />
				</button>
			</div>

			<Header bind:selectedValue={selectedLink} gap="18px" fontSize="13px" links={propertyTabs} />

			<div class="properties background">
				{#if field.componentName == 'Section'}
					<div class="section-help" role="note">
						<strong>How to use Section</strong>
						<p>
							A Section groups all rows below it until the next Section. Add or drag fields into
							those rows to place them inside the section.
						</p>
						<p>
							Change the Label to set the section heading. Collapsible lets users open and close
							the section in preview and render views. Repeatable lets users add copies. Set Max
							Repeats to 0 for no limit.
						</p>
					</div>
				{/if}

				<DisplayContentsWrapper showIf={selectedLink == 'General'}>
					<div class="generalProperties">
						<PropertyPanelLabel bind:field {guid} />
					</div>

					{#if field.componentName == 'Button'}
						<ButtonSpecific bind:field />
					{/if}
				</DisplayContentsWrapper>

				<!-- Html Attributes -->
				{#if field.htmlAttributes}
					{#each Object.entries(field.htmlAttributes) as [name, value]}
						{#if selectedLink == 'General' && !$opts.disabledHtmlAttributes?.includes(name as any) && !fieldComponent.componentOptions.disabledHtmlAttributes?.includes(name as any)}
							<PropertyPanelHtmlAttribute
								{guid}
								name={String(name)}
								bind:value={(field.htmlAttributes as Record<string, any>)[name]}
							/>
						{/if}
					{/each}
				{/if}

				<DisplayContentsWrapper showIf={selectedLink == 'Choices'}>
					{#if hasChoices}
						<PropertyPanelChoices bind:field bind:choiceConfiguration={field.choiceConfiguration} />
					{/if}
				</DisplayContentsWrapper>

				<DisplayContentsWrapper showIf={selectedLink == 'Help'}>
					<PropertyPanelTooltip bind:field />
				</DisplayContentsWrapper>

				<DisplayContentsWrapper showIf={selectedLink == 'Style'}>
					{#if field.componentName == 'Checkbox Group' || field.componentName == 'Radio Group' || field.componentName == 'Matrix'}
						<PropertyPanelChoiceCheckboxRadioSpecific bind:field />
					{/if}
				</DisplayContentsWrapper>

				{#if field.componentName == 'Table'}
					<DisplayContentsWrapper showIf={selectedLink == 'Table'}>
						<TableSpecific bind:field />
					</DisplayContentsWrapper>

					<DisplayContentsWrapper showIf={selectedLink == 'Column'}>
						<TableColumnSpecific bind:field />
					</DisplayContentsWrapper>
				{/if}

				{#if field.componentName == 'Matrix'}
					<DisplayContentsWrapper showIf={selectedLink == 'Matrix'}>
						<PropertyPanelMatrixSpecific bind:field />
					</DisplayContentsWrapper>
				{/if}

				<hr />

				<!-- Custom Data Attributes -->
				{#if field.dataAttributes}
					{#each field.dataAttributes as item}
						{#if !item.tab && selectedLink == 'General'}
							<PropertyPanelDataAttributes {guid} bind:dataAttribute={item} />
						{:else if item.tab == selectedLink}
							<PropertyPanelDataAttributes {guid} bind:dataAttribute={item} />
						{/if}
					{/each}
				{/if}
			</div>
		</div>
	</StyledSidePanel>
{/if}

<style>
	.section-help {
		margin: 0 0 12px;
		padding: 10px 12px;
		border: 1px solid var(--sfb-border, #d7dde5);
		border-radius: 8px;
		background: var(--sfb-accent-soft, #eff6ff);
		color: var(--sfb-text, #1f2937);
		font-size: 13px;
		line-height: 1.45;
	}

	.section-help strong {
		display: block;
		margin-bottom: 4px;
		font-size: 13px;
	}

	.section-help p {
		margin: 4px 0 0;
	}
</style>
