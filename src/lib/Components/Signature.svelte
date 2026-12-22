<!-- https://github.com/szimek/signature_pad -->
<script lang="ts">
	import type { Field, FormTab, ComponentOptions, ValidationResult } from '#lib/Utils/types';
	import { convertDataAttributes } from '#lib/Utils/Utils';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import { conditionManager } from '#lib/Utils/store';

	import { onMount } from 'svelte';
	import SignaturePad from 'signature_pad';
	import { getErrorMessage_Required } from '#lib/lib/Validation';

	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;

	export function validateUserInput(): ValidationResult {
		if (field.htmlAttributes?.required && (!signaturePad || signaturePad.isEmpty())) {
			return { field: field, errors: [getErrorMessage_Required({ field })] };
		}
	}

	export function customGetUserData() {
		return signaturePad && !signaturePad.isEmpty()
			? signaturePad.toData()
			: field.htmlAttributes.value;
	}

	export function customUserInputSerialization() {
		return signaturePad && !signaturePad.isEmpty()
			? signaturePad.toData()
			: (field.htmlAttributes.value ?? []);
	}

	let signaturePad: SignaturePad;
	function resizeCanvas() {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const ratio = Math.max(window.devicePixelRatio ?? 1, 1);
		canvas.width = canvas.offsetWidth * ratio;
		canvas.height = canvas.offsetHeight * ratio;
		ctx.scale(ratio, ratio);
		signaturePad.clear(); // otherwise, isEmpty() might return incorrect value
	}

	let canvas: HTMLCanvasElement;
	onMount(() => {
		signaturePad = new SignaturePad(canvas, { ...componentOptions.customAttribute });
		signaturePad.addEventListener('endStroke', () => {
			field.htmlAttributes.value = customUserInputSerialization();
			$conditionManager.EvaluateFieldValue(undefined, field);
		});

		resizeCanvas();

		window.addEventListener('resize', resizeCanvas);
		return () => window.removeEventListener('resize', resizeCanvas);
	});

	$: {
		if (signaturePad) {
			if (field.htmlAttributes.disabled) {
				signaturePad.off();
			} else {
				signaturePad.on();
			}
		}
	}

	export function isEmpty() {
		return !isFilled();
	}

	export function isFilled() {
		return signaturePad ? !signaturePad.isEmpty() : false;
	}

	export function customClear() {
		signaturePad?.clear();
		field.htmlAttributes.value = null;
		$conditionManager.EvaluateFieldValue(undefined, field);
	}
</script>

<GroupSlot bind:field>
	<ComponentLabel {field} />

	<div class="wrapper">
		<canvas
			style={field.htmlAttributes.style}
			class="canvas"
			bind:this={canvas}
			id={field.htmlAttributes.id}
			name={field.htmlAttributes.name}
			{...convertDataAttributes(field.dataAttributes)}
		/>

		{#if !field.htmlAttributes.disabled && field.dataAttributes && field.dataAttributes.find((x) => x.name == 'controls')?.value === true}
			<div class="controls">
				<button
					title="Undo"
					on:click={() => {
						var data = signaturePad.toData();
						if (data) {
							data.pop(); // remove the last dot or line
							signaturePad.fromData(data);
						}
					}}>↩</button
				>
				<button title="Clear" on:click={() => customClear()}>✖</button>
			</div>
		{/if}
	</div>
</GroupSlot>

<style>
	.wrapper {
		border: 2px solid #eee;
		border-radius: 3px;
	}
	.canvas {
		width: 100%;
	}
	.controls {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
</style>
