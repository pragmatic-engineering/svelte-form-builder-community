<script lang="ts">
	import type { Field, FormDefinition, FormTab } from '#lib/Utils/types';
	import {
		isDraggingStore,
		dropTargetRowIndexStore,
		isPointerOverFieldStore,
		focusedField,
		isComponentSelectionDragging,
		opts,
		view,
		componentInstances,
		isComponentDragging,
		rendering,
		formMounted,
		numFormsMounted,
		selectedField,
		fieldRenderVersions
	} from '#lib/Utils/store';
	import LeftRightDropTarget from '#lib/Form/DragNDrop/LeftRight.svelte';
	import TopBottomDropTarget from '#lib/Form/DragNDrop/TopBottom.svelte';
	import { fade } from 'svelte/transition';
	import { DragNDrop } from '#lib/Form/DragNDrop/DragNDrop';
	import FieldQuickMenu from '#lib/Form/QuickMenu/QuickMenu.svelte';
	import { QuickMenuUtils } from '#lib/Form/QuickMenu/QuickMenuUtils';
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import { CScope, scrollTo } from '#lib/Utils/Utils';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { TabManager } from '#lib/Tabs/TabManager';
	import { toast } from '#lib/toast';
	import { onDestroy, onMount } from 'svelte';
	import SectionRows from '#lib/Views/SectionRows.svelte';

	onMount(() => {
		if ($opts.builderAPIEvents?.onFormMounted) {
			$opts.builderAPIEvents?.onFormMounted.call(undefined, definition);
		}
		$formMounted = true;
		$numFormsMounted += 1;
	});

	export let definition: FormDefinition;
	$: tab = definition.tab as FormTab;
	$: rows = definition.rows;

	let DnD = new DragNDrop();
	$: isDragging = $isDraggingStore && $isComponentDragging;
	$: dropTargetRowIndex = $dropTargetRowIndexStore;

	$: isPointerOver = $isPointerOverFieldStore;
	$: pointerOverField = $focusedField;
	$: justifyContent = isDragging ? 'space-around' : '';

	//Make it so that during build, sync any value set as the default value.
	function syncDefaultValue(field: Field) {
		if ($view == 'build') {
			field.defaultValue = field.htmlAttributes.value;
		}
		return '';
	}

	//Pair of functions to allow the user to highlight text inside the build controls without the annoyance of underlying DnD trying to take over and move it
	let pointerInsideComponent = false;
	function onPointerLeaveComponent(e: MouseEvent) {
		const element = e.currentTarget as HTMLElement | null;
		if (element && e.relatedTarget instanceof Node && element.contains(e.relatedTarget)) {
			//Pointer is technically still in the component area
			return;
		}

		pointerInsideComponent = false;
	}

	function onPointerEnterComponent() {
		pointerInsideComponent = true;
	}

	type TouchDrag = { sourceId: string; targetId: string | null; position: 'before' | 'after' };
	let touchDrag: TouchDrag | null = null;
	let touchDragSource: Field | null = null;

	function startTouchDrag(event: PointerEvent, field: Field) {
		if ($view !== 'build' || $opts.disableDragNDropComponents) {
			return;
		}
		const sourceId = field.htmlAttributes?.id;
		if (!sourceId) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		selectedField.set(field);
		touchDragSource = field;
		touchDrag = { sourceId, targetId: null, position: 'before' };
		window.addEventListener('pointermove', onTouchDragMove, { passive: false });
		window.addEventListener('pointerup', onTouchDragEnd);
		window.addEventListener('pointercancel', cancelTouchDrag);
	}

	function onTouchDragMove(event: PointerEvent) {
		if (!touchDrag) {
			return;
		}
		event.preventDefault();

		const edge = 76;
		if (event.clientY < edge) {
			window.scrollBy(0, -14);
		} else if (event.clientY > window.innerHeight - edge) {
			window.scrollBy(0, 14);
		}

		const element = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
		const control = element?.closest('[data-sfb-field-id]') as HTMLElement | null;
		const targetId = control?.dataset.sfbFieldId ?? null;
		if (!targetId || targetId === touchDrag.sourceId) {
			touchDrag = { ...touchDrag, targetId: null };
			return;
		}

		const rect = control!.getBoundingClientRect();
		const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
		touchDrag = { ...touchDrag, targetId, position };
	}

	function onTouchDragEnd() {
		if (!touchDrag) {
			return;
		}
		const drag = touchDrag;
		const source = touchDragSource;
		cleanupTouchDrag();
		if (!drag.targetId || !source) {
			return;
		}

		const activeTab = TabManager.getActiveTabDefinition();
		const target = DefinitionManager.getFieldInfo({ id: drag.targetId })?.field;
		if (!activeTab?.tab?.id || !target) {
			return;
		}

		if (DefinitionManager.moveFieldRelative(activeTab.tab.id, source, target, drag.position)) {
			selectedField.set(source);
			scrollTo(source);
			toast.success('Field moved');
		}
	}

	function cancelTouchDrag() {
		cleanupTouchDrag();
	}

	function cleanupTouchDrag() {
		touchDrag = null;
		touchDragSource = null;
		window.removeEventListener('pointermove', onTouchDragMove);
		window.removeEventListener('pointerup', onTouchDragEnd);
		window.removeEventListener('pointercancel', cancelTouchDrag);
	}

	onDestroy(() => {
		cleanupTouchDrag();
		numFormsMounted.update((count) => Math.max(0, count - 1));
	});
</script>

{#if $view == 'build' || $rendering}
	<div in:fade|global style="flex-grow: 2;">
		{#if $rendering}
			<SectionRows {definition} {tab} />
		{:else if rows.length > 0}
			{#each [...rows] as row, rowIndex}
				<!-- Top Dropzone -->
				{#if DnD.showTopBottomDropzone(isDragging, dropTargetRowIndex, rowIndex, $isComponentSelectionDragging)}
					<TopBottomDropTarget on:drop={(e) => DnD.dropToNewRow(e, rowIndex)} />
				{/if}

				<div class={CScope('container')}>
					<div
						class={CScope('row')}
						id={row.rowID.toString()}
						in:fade={{ duration: 120 }}
						style:justify-content={justifyContent}
					>
						{#each row.fields as field, fieldIndex (field.htmlAttributes.id)}
							{@const componentImport = DefinitionManager.getFieldComponent(field)}
							{syncDefaultValue(field)}
							{#if componentImport}
								<!-- Left Dropzone -->
								{#if DnD.showLeftDropzone(isDragging, dropTargetRowIndex, rowIndex, row, fieldIndex, $isComponentSelectionDragging)}
									<LeftRightDropTarget
										on:drop={(e) => DnD.dropToExistingRow(e, rowIndex, fieldIndex)}
									/>
								{/if}

								<!-- Component Wrapper -->
								<!-- svelte-ignore a11y_no_static_element_interactions -->
								{#key $fieldRenderVersions[field.htmlAttributes?.id ?? ''] ?? 0}
									<div
										in:fade|global={{ duration: 120 }}
										class="{CScope('control')} col"
										style:display={field.hidden ? 'none' : undefined}
										class:selected={$selectedField?.htmlAttributes?.id === field.htmlAttributes.id}
										class:touch-dragging={touchDrag?.sourceId === field.htmlAttributes.id}
										class:drop-before={touchDrag?.targetId === field.htmlAttributes.id &&
											touchDrag?.position === 'before'}
										class:drop-after={touchDrag?.targetId === field.htmlAttributes.id &&
											touchDrag?.position === 'after'}
										data-sfb-field-id={field.htmlAttributes.id}
										style:justify-content={justifyContent}
										draggable={$view == 'build' &&
											!$opts.disableDragNDropComponents &&
											!pointerInsideComponent}
										on:click={() => $view == 'build' && QuickMenuUtils.selectField(field)}
										on:pointerover={(e) =>
											$view == 'build' && !$isDraggingStore && QuickMenuUtils.pointerOver(e, field)}
										on:pointerleave={(e) =>
											!pointerInsideComponent && QuickMenuUtils.pointerLeave(e, field)}
										on:dragstart={(e) =>
											$view == 'build' && DnD.componentDragStart(e, field, rowIndex, fieldIndex)}
										on:dragenter={(e) =>
											$view == 'build' && DnD.componentDragEnter(e, field, rowIndex)}
										on:dragover={(e) => $view == 'build' && DnD.componentDragOver(e, field)}
										on:dragend={(e) => $view == 'build' && DnD.componentDragEnd(e, field)}
									>
										{#if $view == 'build' && $selectedField?.htmlAttributes?.id === field.htmlAttributes.id && !$opts.disableDragNDropComponents}
											<button
												type="button"
												class="mobile-drag-handle"
												aria-label={`Drag ${field.labelAttributes?.label ?? field.componentName} to reorder`}
												title="Drag to reorder"
												on:pointerdown={(e) => startTouchDrag(e, field)}
											>
												<Icon type="VerticalGrip" size="18px" />
											</button>
										{/if}

										<span class={CScope('component-wrap')}>
											<!-- Quick Menu -->
											<div class="quick-menu">
												{#if $selectedField?.htmlAttributes?.id === field.htmlAttributes.id || (isPointerOver && pointerOverField == field)}
													<FieldQuickMenu
														{field}
														{tab}
														componentOptions={componentImport.componentOptions}
													/>
												{/if}
											</div>

											<!-- Dynamic Component -->
											<svelte:component
												this={componentImport.component}
												componentOptions={componentImport.componentOptions}
												{tab}
												bind:field
												bind:this={$componentInstances[field.htmlAttributes?.id ?? '']}
												on:pointerleave={onPointerLeaveComponent}
												on:pointerenter={onPointerEnterComponent}
											/>
										</span>
									</div>
								{/key}

								<!-- Right Dropzone -->
								{#if DnD.showRightDropzone(isDragging, dropTargetRowIndex, rowIndex, row, fieldIndex, $isComponentSelectionDragging)}
									<LeftRightDropTarget
										on:drop={(e) => DnD.dropToExistingRow(e, rowIndex, fieldIndex + 1)}
									/>
								{/if}
							{:else}
								<p>
									A Component with name <b>{field.componentName}</b> was not provided -- Check the
									imports provided in the <b>componentOptions</b> prop & case sensitivity of componentName
								</p>
							{/if}
						{/each}
					</div>
				</div>

				<!-- Bottom Dropzone -->
				{#if DnD.showTopBottomDropzone(isDragging, dropTargetRowIndex, rowIndex, $isComponentSelectionDragging)}
					<TopBottomDropTarget on:drop={(e) => DnD.dropToNewRow(e, rowIndex + 1)} />
				{/if}
			{/each}
		{:else if $view == 'build'}
			<TopBottomDropTarget
				on:drop={(e) => DnD.dropToNewRow(e, 0)}
				height="90%"
				text="No fields yet. Drag a field here, or use Add field."
			/>
		{/if}
	</div>
{/if}

<style>
	:global(.svelte-fb-row) {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 8px;
		flex-grow: 1;
		margin-bottom: 8px;
		padding: 2px;
		border-radius: 8px;
	}

	:global(.svelte-fb-control) {
		position: relative;
		display: flex;
		align-items: flex-start;
		flex-grow: 1;
		min-width: 0;
		padding: 12px;
		border: 1px solid transparent;
		border-radius: 9px;
		box-sizing: border-box;
		transition:
			border-color 150ms ease,
			background-color 150ms ease,
			box-shadow 150ms ease;
	}

	.svelte-fb-control:hover {
		border-color: #bfdbfe;
		background-color: #fbfdff;
	}

	.svelte-fb-control.selected {
		border-color: #2563eb;
		background-color: #f8fbff;
		box-shadow: 0 0 0 1px #bfdbfe;
	}

	.svelte-fb-control.touch-dragging {
		opacity: 0.55;
	}

	.svelte-fb-control.drop-before::before,
	.svelte-fb-control.drop-after::after {
		content: '';
		position: absolute;
		left: 8px;
		right: 8px;
		height: 3px;
		border-radius: 999px;
		background: #2563eb;
		z-index: 7;
		pointer-events: none;
	}

	.svelte-fb-control.drop-before::before {
		top: -6px;
	}

	.svelte-fb-control.drop-after::after {
		bottom: -6px;
	}

	.quick-menu {
		position: absolute;
		top: -15px;
		right: 8px;
		z-index: 6;
		min-height: 0;
		cursor: pointer;
	}

	.mobile-drag-handle {
		display: none;
	}

	:global(.svelte-fb-component-wrap) {
		flex-grow: 1;
		min-width: 0;
		line-height: 20px;
	}

	:global(.svelte-fb-component-wrap input),
	:global(.svelte-fb-component-wrap select),
	:global(.svelte-fb-component-wrap textarea) {
		font-size: 16px;
		line-height: 1.5;
	}

	@media (max-width: 900px) {
		:global(.svelte-fb-row) {
			flex-direction: column;
			align-items: stretch;
			gap: 6px;
		}

		:global(.svelte-fb-control) {
			width: 100%;
			padding: 14px 12px;
			margin-bottom: 4px;
		}

		.quick-menu {
			display: none;
		}

		.mobile-drag-handle {
			display: inline-flex;
			position: absolute;
			top: 4px;
			right: 4px;
			z-index: 8;
			align-items: center;
			justify-content: center;
			width: 36px;
			height: 36px;
			padding: 0;
			border: 1px solid #cbd5e1;
			border-radius: 8px;
			background: #ffffff;
			color: #475569;
			box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);
			touch-action: none;
			cursor: grab;
		}

		.mobile-drag-handle:active {
			cursor: grabbing;
		}

		.mobile-drag-handle:focus-visible {
			outline: 2px solid #2563eb;
			outline-offset: 1px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.svelte-fb-control) {
			transition: none;
		}
	}
</style>
