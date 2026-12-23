<!-- https://www.tiny.cloud/docs/integrations/svelte/ -->
<script lang="ts">
	import Editor from '@tinymce/tinymce-svelte';
	import type { ComponentOptions, Field, ValidationResult } from '#lib/Utils/types';
	import { getErrorMessage_Required } from '#lib/lib/Validation';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import { onMount } from 'svelte';
	import { conditionManager } from '#lib/Utils/store';

	export let field: Field;
	export let componentOptions: ComponentOptions;

	const defaultSrc = 'https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.2.0/tinymce.min.js';

	// tinymce-svelte uses a bindable value with a fallback, so never bind undefined.
	let editorValue: string =
		typeof field.htmlAttributes.value === 'string' ? field.htmlAttributes.value : '';
	let lastSyncedValue = editorValue;

	$: {
		const incoming =
			typeof field.htmlAttributes.value === 'string' ? field.htmlAttributes.value : '';
		if (incoming !== lastSyncedValue) {
			editorValue = incoming;
			lastSyncedValue = incoming;
		}
	}

	$: {
		if (editorValue !== lastSyncedValue) {
			lastSyncedValue = editorValue;
			field.htmlAttributes.value = editorValue;
			$conditionManager.EvaluateFieldValue(undefined, field);
		}
	}

	onMount(() => {
		if (!componentOptions.customAttribute) {
			componentOptions.customAttribute = {};
			componentOptions.customAttribute.conf = {};
		}
	});

	export function validateUserInput(): ValidationResult {
		if (!field.htmlAttributes.value && field.htmlAttributes.required) {
			return { field, errors: [getErrorMessage_Required({ field })] };
		}
	}

	export function customGetUserData() {
		return field.htmlAttributes.value;
	}

	export function customUserInputSerialization() {
		return encodeURIComponent(field.htmlAttributes.value ?? '');
	}
</script>

<GroupSlot bind:field>
	<ComponentLabel {field} />

	<Editor
		apiKey={componentOptions.customAttribute && componentOptions.customAttribute.apiKey}
		channel={componentOptions.customAttribute && componentOptions.customAttribute.channel}
		id={(field.htmlAttributes.id as string | undefined) ?? undefined}
		inline={componentOptions.customAttribute && componentOptions.customAttribute.inline}
		disabled={field.htmlAttributes.disabled ?? false}
		scriptSrc={(componentOptions.customAttribute && componentOptions.customAttribute.scriptSrc) ??
			defaultSrc}
		conf={componentOptions.customAttribute && componentOptions.customAttribute.conf}
		bind:value={editorValue}
		activate={(e) =>
			componentOptions?.customEvents?.activate &&
			componentOptions?.customEvents?.activate.call(undefined, e)}
		addundo={(e) =>
			componentOptions?.customEvents?.addundo &&
			componentOptions?.customEvents?.addundo.call(undefined, e)}
		beforeaddundo={(e) =>
			componentOptions?.customEvents?.beforeaddundo &&
			componentOptions?.customEvents?.beforeaddundo.call(undefined, e)}
		beforeexeccommand={(e) =>
			componentOptions?.customEvents?.beforeexeccommand &&
			componentOptions?.customEvents?.beforeexeccommand.call(undefined, e)}
		beforegetcontent={(e) =>
			componentOptions?.customEvents?.beforegetcontent &&
			componentOptions?.customEvents?.beforegetcontent.call(undefined, e)}
		beforerenderui={(e) =>
			componentOptions?.customEvents?.beforerenderui &&
			componentOptions?.customEvents?.beforerenderui.call(undefined, e)}
		beforesetcontent={(e) =>
			componentOptions?.customEvents?.beforesetcontent &&
			componentOptions?.customEvents?.beforesetcontent.call(undefined, e)}
		beforepaste={(e) =>
			componentOptions?.customEvents?.beforepaste &&
			componentOptions?.customEvents?.beforepaste.call(undefined, e)}
		blur={(e) => {
			componentOptions?.customEvents?.blur?.call(undefined, e);
			$conditionManager.EvaluateFieldValue(e, field);
		}}
		change={(e) =>
			componentOptions?.customEvents?.change &&
			componentOptions?.customEvents?.change.call(undefined, e)}
		clearundos={(e) =>
			componentOptions?.customEvents?.clearundos &&
			componentOptions?.customEvents?.clearundos.call(undefined, e)}
		click={(e) =>
			componentOptions?.customEvents?.click &&
			componentOptions?.customEvents?.click.call(undefined, e)}
		contextmenu={(e) =>
			componentOptions?.customEvents?.contextmenu &&
			componentOptions?.customEvents?.contextmenu.call(undefined, e)}
		copy={(e) =>
			componentOptions?.customEvents?.copy &&
			componentOptions?.customEvents?.copy.call(undefined, e)}
		cut={(e) =>
			componentOptions?.customEvents?.cut && componentOptions?.customEvents?.cut.call(undefined, e)}
		dblclick={(e) =>
			componentOptions?.customEvents?.dblclick &&
			componentOptions?.customEvents?.dblclick.call(undefined, e)}
		deactivate={(e) =>
			componentOptions?.customEvents?.deactivate &&
			componentOptions?.customEvents?.deactivate.call(undefined, e)}
		dirty={(e) =>
			componentOptions?.customEvents?.dirty &&
			componentOptions?.customEvents?.dirty.call(undefined, e)}
		drag={(e) =>
			componentOptions?.customEvents?.drag &&
			componentOptions?.customEvents?.drag.call(undefined, e)}
		dragdrop={(e) =>
			componentOptions?.customEvents?.dragdrop &&
			componentOptions?.customEvents?.dragdrop.call(undefined, e)}
		dragend={(e) =>
			componentOptions?.customEvents?.dragend &&
			componentOptions?.customEvents?.dragend.call(undefined, e)}
		draggesture={(e) =>
			componentOptions?.customEvents?.draggesture &&
			componentOptions?.customEvents?.draggesture.call(undefined, e)}
		dragover={(e) =>
			componentOptions?.customEvents?.dragover &&
			componentOptions?.customEvents?.dragover.call(undefined, e)}
		drop={(e) =>
			componentOptions?.customEvents?.drop &&
			componentOptions?.customEvents?.drop.call(undefined, e)}
		execcommand={(e) =>
			componentOptions?.customEvents?.execcommand &&
			componentOptions?.customEvents?.execcommand.call(undefined, e)}
		focus={(e) =>
			componentOptions?.customEvents?.focus &&
			componentOptions?.customEvents?.focus.call(undefined, e)}
		focusin={(e) =>
			componentOptions?.customEvents?.focusin &&
			componentOptions?.customEvents?.focusin.call(undefined, e)}
		focusout={(e) =>
			componentOptions?.customEvents?.focusout &&
			componentOptions?.customEvents?.focusout.call(undefined, e)}
		getcontent={(e) =>
			componentOptions?.customEvents?.getcontent &&
			componentOptions?.customEvents?.getcontent.call(undefined, e)}
		hide={(e) =>
			componentOptions?.customEvents?.hide &&
			componentOptions?.customEvents?.hide.call(undefined, e)}
		init={(e) =>
			componentOptions?.customEvents?.init &&
			componentOptions?.customEvents?.init.call(undefined, e)}
		keydown={(e) =>
			componentOptions?.customEvents?.keydown &&
			componentOptions?.customEvents?.keydown.call(undefined, e)}
		keypress={(e) =>
			componentOptions?.customEvents?.keypress &&
			componentOptions?.customEvents?.keypress.call(undefined, e)}
		keyup={(e) =>
			componentOptions?.customEvents?.keyup &&
			componentOptions?.customEvents?.keyup.call(undefined, e)}
		loadcontent={(e) =>
			componentOptions?.customEvents?.loadcontent &&
			componentOptions?.customEvents?.loadcontent.call(undefined, e)}
		mousedown={(e) =>
			componentOptions?.customEvents?.mousedown &&
			componentOptions?.customEvents?.mousedown.call(undefined, e)}
		mouseenter={(e) =>
			componentOptions?.customEvents?.mouseenter &&
			componentOptions?.customEvents?.mouseenter.call(undefined, e)}
		mouseleave={(e) =>
			componentOptions?.customEvents?.mouseleave &&
			componentOptions?.customEvents?.mouseleave.call(undefined, e)}
		mousemove={(e) =>
			componentOptions?.customEvents?.mousemove &&
			componentOptions?.customEvents?.mousemove.call(undefined, e)}
		mouseout={(e) =>
			componentOptions?.customEvents?.mouseout &&
			componentOptions?.customEvents?.mouseout.call(undefined, e)}
		mouseover={(e) =>
			componentOptions?.customEvents?.mouseover &&
			componentOptions?.customEvents?.mouseover.call(undefined, e)}
		mouseup={(e) =>
			componentOptions?.customEvents?.mouseup &&
			componentOptions?.customEvents?.mouseup.call(undefined, e)}
		nodechange={(e) =>
			componentOptions?.customEvents?.nodechange &&
			componentOptions?.customEvents?.nodechange.call(undefined, e)}
		objectresizestart={(e) =>
			componentOptions?.customEvents?.objectresizestart &&
			componentOptions?.customEvents?.objectresizestart.call(undefined, e)}
		objectresized={(e) =>
			componentOptions?.customEvents?.objectresized &&
			componentOptions?.customEvents?.objectresized.call(undefined, e)}
		objectselected={(e) =>
			componentOptions?.customEvents?.objectselected &&
			componentOptions?.customEvents?.objectselected.call(undefined, e)}
		paste={(e) =>
			componentOptions?.customEvents?.paste &&
			componentOptions?.customEvents?.paste.call(undefined, e)}
		postprocess={(e) =>
			componentOptions?.customEvents?.postprocess &&
			componentOptions?.customEvents?.postprocess.call(undefined, e)}
		postrender={(e) =>
			componentOptions?.customEvents?.postrender &&
			componentOptions?.customEvents?.postrender.call(undefined, e)}
		preprocess={(e) =>
			componentOptions?.customEvents?.preprocess &&
			componentOptions?.customEvents?.preprocess.call(undefined, e)}
		progressstate={(e) =>
			componentOptions?.customEvents?.progressstate &&
			componentOptions?.customEvents?.progressstate.call(undefined, e)}
		redo={(e) =>
			componentOptions?.customEvents?.redo &&
			componentOptions?.customEvents?.redo.call(undefined, e)}
		remove={(e) =>
			componentOptions?.customEvents?.remove &&
			componentOptions?.customEvents?.remove.call(undefined, e)}
		reset={(e) =>
			componentOptions?.customEvents?.reset &&
			componentOptions?.customEvents?.reset.call(undefined, e)}
		resizeeditor={(e) =>
			componentOptions?.customEvents?.resizeeditor &&
			componentOptions?.customEvents?.resizeeditor.call(undefined, e)}
		savecontent={(e) =>
			componentOptions?.customEvents?.savecontent &&
			componentOptions?.customEvents?.savecontent.call(undefined, e)}
		selectionchange={(e) =>
			componentOptions?.customEvents?.selectionchange &&
			componentOptions?.customEvents?.selectionchange.call(undefined, e)}
		setattrib={(e) =>
			componentOptions?.customEvents?.setattrib &&
			componentOptions?.customEvents?.setattrib.call(undefined, e)}
		setcontent={(e) =>
			componentOptions?.customEvents?.setcontent &&
			componentOptions?.customEvents?.setcontent.call(undefined, e)}
		show={(e) =>
			componentOptions?.customEvents?.show &&
			componentOptions?.customEvents?.show.call(undefined, e)}
		submit={(e) =>
			componentOptions?.customEvents?.submit &&
			componentOptions?.customEvents?.submit.call(undefined, e)}
		undo={(e) =>
			componentOptions?.customEvents?.undo &&
			componentOptions?.customEvents?.undo.call(undefined, e)}
		visualaid={(e) =>
			componentOptions?.customEvents?.visualaid &&
			componentOptions?.customEvents?.visualaid.call(undefined, e)}
	/>
</GroupSlot>
