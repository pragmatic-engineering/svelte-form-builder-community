<script lang="ts" context="module">
	export interface StarsConfig {
		readOnly?: boolean | undefined | null;
		countStars: number;
		range: {
			min?: number;
			max?: number;
			step?: number;
		};
		score: number;
		showScore?: boolean;
		starConfig: StarConfig;
	}

	export interface StarConfig {
		size?: number;
		fillColor?: string;
		strokeColor?: string;
	}
</script>

<!-- https://github.com/ErnaneJ/svelte-star-rating -->
<script lang="ts">
	// import StarRating from '@ernane/svelte-star-rating';
	import StarRating from '#lib/Utils/MiscComponents/StarFork/StarRating2.svelte';

	import type { Field, FormTab, ComponentOptions, ValidationResult } from '#lib/Utils/types';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';

	import { getErrorMessage_Required } from '#lib/lib/Validation';
	import { conditionManager } from '#lib/Utils/store';

	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;
	void field;
	void componentOptions;
	void tab;

	const initialScore = Number(field.htmlAttributes.value);
	let config: StarsConfig = {
		starConfig: {},
		range: {},
		score: Number.isFinite(initialScore) ? initialScore : 0,
		countStars: 5
	};

	$: config.showScore = field.dataAttributes?.find((x) => x.name == 'showScore')?.value;
	$: config.readOnly = field.htmlAttributes.readonly || field.htmlAttributes.disabled;
	$: config.countStars = field.dataAttributes?.find((x) => x.name == 'countStars')?.value;

	$: config.range.min = 0;
	$: config.range.max = config.countStars;
	$: config.range.step = field.dataAttributes?.find((x) => x.name == 'ratingStep')?.value;

	config.starConfig = {};
	$: config.starConfig.size = field.dataAttributes?.find((x) => x.name == 'size')?.value;
	$: config.starConfig.fillColor = field.dataAttributes?.find((x) => x.name == 'fillColor')?.value;
	$: config.starConfig.strokeColor = field.dataAttributes?.find(
		(x) => x.name == 'strokeColor'
	)?.value;

	$: {
		//Set defaults if not set
		if (!config.range.step) {
			config.range.step = 0.5;
		}
		if (!config.range.min) {
			config.range.min = 0;
		}

		if (!config.range.max) {
			config.range.max = 5;
		}

		if (!field.dataAttributes?.find((x) => x.name == 'countStars')?.value) {
			config.countStars = 5;
		}

		if (!field.dataAttributes?.find((x) => x.name == 'showScore')?.value) {
			config.showScore = false;
		}

		if (!field.dataAttributes?.find((x) => x.name == 'size')?.value) {
			config.starConfig.size = 30;
		}

		if (!field.dataAttributes?.find((x) => x.name == 'fillColor')?.value) {
			config.starConfig.fillColor = '#F9ED4F';
		}
		if (!field.dataAttributes?.find((x) => x.name == 'strokeColor')?.value) {
			config.starConfig.strokeColor = 'black';
		}
	}

	export function customGetUserData() {
		return config.score;
	}

	export function isEmpty() {
		return !isFilled();
	}

	export function isFilled() {
		return Number(config.score) > 0;
	}

	export function validateUserInput(): ValidationResult {
		field.htmlAttributes.value = customGetUserData();

		if (field.htmlAttributes?.required && !field.htmlAttributes.value) {
			return { field: field, errors: [getErrorMessage_Required({ field })] };
		}
	}

	export function triggerConditionChange() {
		field.htmlAttributes.value = config.score;
		$conditionManager.EvaluateFieldValue && $conditionManager.EvaluateFieldValue(undefined, field);
	}

	export function customClear() {
		config.score = 0;
		field.htmlAttributes.value = 0;
		$conditionManager.EvaluateFieldValue && $conditionManager.EvaluateFieldValue(undefined, field);
	}
</script>

<GroupSlot bind:field>
	<ComponentLabel {field} />

	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div on:pointerleave on:pointerenter>
		{#if config}
			<StarRating bind:config on:change={triggerConditionChange} />
		{/if}
	</div>
</GroupSlot>
