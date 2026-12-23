<script lang="ts">
	import type { ComponentImport, Field, FormTab } from '#lib/Utils/types';
	import { componentInstances } from '#lib/Utils/store';

	export let field: Field;
	export let componentImport: ComponentImport;
	export let tab: FormTab;
	export let sectionProps: Record<string, unknown> = {};
</script>

<svelte:component
	this={componentImport.component}
	componentOptions={componentImport.componentOptions}
	{tab}
	{...sectionProps}
	bind:field
	bind:this={$componentInstances[field.htmlAttributes?.id ?? '']}
/>
