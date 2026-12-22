<script lang="ts">
	export let field: any;
	export let componentOptions: any;
	export let tab: any;
	let value = '';
</script>

<div class="fixture-field">
	<label for={field.htmlAttributes.id}>{field.labelAttributes?.label}</label>
	<input id={field.htmlAttributes.id} name={field.htmlAttributes.name} bind:value />
</div>
