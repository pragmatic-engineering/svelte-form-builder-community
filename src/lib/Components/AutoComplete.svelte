<!-- https://github.com/mskocik/svelecte -->
<script lang="ts">
	import Svelecte from 'svelecte';

	import type { ComponentOptions, Field, FormTab, ValidationResult } from '#lib/Utils/types';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import { getErrorMessage_Required } from '#lib/lib/Validation';
	import { conditionManager } from '#lib/Utils/store';

	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;

	export function validateUserInput(): ValidationResult {
		if (
			field.htmlAttributes?.required &&
			(!field.htmlAttributes.value || !field.htmlAttributes.value.length)
		) {
			return { field: field, errors: [getErrorMessage_Required({ field })] };
		}
	}
</script>

<GroupSlot bind:field>
	<ComponentLabel {field} />

	<div on:pointerleave on:pointerenter>
		<Svelecte
			options={field.choiceConfiguration?.choices ?? []}
			creatable={field.choiceConfiguration?.enableOther ?? undefined}
			bind:value={field.htmlAttributes.value}
			multiple={field.htmlAttributes.multiple ?? undefined}
			name={(field.htmlAttributes.name as string | undefined) ?? undefined}
			disabled={field.htmlAttributes.disabled ?? undefined}
			required={field.htmlAttributes.required ?? undefined}
			max={typeof field.htmlAttributes.max === 'number' ? field.htmlAttributes.max : undefined}
			inputId={(field.htmlAttributes.id as string | undefined) ?? undefined}
			labelField="label"
			valueField="value"
			onChange={() => {
				$conditionManager.EvaluateFieldValue(undefined, field);
			}}
		/>
	</div>
</GroupSlot>
