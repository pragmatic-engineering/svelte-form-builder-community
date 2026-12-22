<script lang="ts">
	export let value = '';
	export let id: string | undefined = undefined;
	export let disabled = false;
	export let scriptSrc: string | undefined = undefined;
	export let conf: unknown = undefined;
	export let inline: unknown = undefined;
</script>

<textarea
	{id}
	{disabled}
	data-editor="tinymce"
	data-script-src={scriptSrc}
	data-conf={JSON.stringify(conf ?? {})}
	data-inline={String(inline ?? '')}
	bind:value
></textarea>
