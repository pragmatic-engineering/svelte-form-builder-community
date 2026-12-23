<script lang="ts">
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	import { view } from '#lib/Utils/store';
	import BuildTools from '#lib/Tools/BuildTools.svelte';
	import RenderTools from '#lib/Tools/RenderTools.svelte';

	let contentData: string = '';
	let copyBlink = false;
	let customContentData: any = '';
	let copyStatus = '';

	//Watch $view in order to clear the data when switching views
	$: {
		$view;
		contentData = '';
		customContentData = '';
	}

	//Don't allow both customContentData and contentData to show at the same time
	$: {
		if (contentData) {
			customContentData = '';
		}
		if (customContentData) {
			contentData = '';
		}
	}

	async function copyContent() {
		try {
			await navigator.clipboard.writeText(contentData);
			copyBlink = true;
			copyStatus = 'Copied to clipboard';
			setTimeout(() => {
				copyBlink = false;
				copyStatus = '';
			}, 1600);
		} catch {
			copyStatus = 'Could not copy. Select the text and copy it manually.';
		}
	}
</script>

<div class="wrapper">
	<div class="sidebar">
		{#if $view == 'build'}
			<BuildTools bind:contentData bind:customContentData />
		{:else if $view == 'preview'}
			<RenderTools bind:contentData bind:customContentData />
		{/if}
	</div>

	<div class="content" class:has-content={Boolean(contentData)}>
		{#if contentData}
			<div class="content-toolbar">
				<button type="button" class="tool-button" on:click={() => (contentData = '')} aria-label="Clear output">
					<Icon type="Close" />
				</button>

				<button
					type="button"
					class="tool-button"
					title="Copy to Clipboard"
					aria-label="Copy to Clipboard"
					on:click={copyContent}
				>
					<Icon type="Copy" />
				</button>
				<span class="copyText" aria-live="polite">{copyStatus}</span>
			</div>
		{/if}
		<div class="content-body">
			{#key contentData}
				<pre>{contentData}</pre>
			{/key}

			{#key customContentData}
				<div class="custom-content">
					{@html customContentData}
				</div>
			{/key}
		</div>
	</div>
</div>

<style>
	.copyText {
		font-size: 13px;
		color: #166534;
	}

	.wrapper {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		min-width: 0;
		max-width: 100%;
		box-sizing: border-box;
		border-bottom: 1px solid var(--sfb-border, #e2e8f0);
		background: var(--sfb-surface, #ffffff);
		color: var(--sfb-text, #1f2937);
	}

	.sidebar {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		padding: 8px;
		background: #f8fafc;
	}

	.content {
		min-width: 0;
	}

	.content.has-content {
		border-left: 1px solid #e2e8f0;
	}

	.content-toolbar {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px;
		border-bottom: 1px solid #e2e8f0;
	}

	.content-body {
		min-width: 0;
	}

	pre {
		margin: 0;
		padding: 12px;
		max-height: 320px;
		overflow: auto;
		background: #f8fafc;
		color: #0f172a;
		font-size: 12px;
		line-height: 1.5;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.custom-content {
		padding: 12px;
		overflow-x: auto;
	}

	.custom-content :global(a) {
		color: #1d4ed8;
	}

	@media (max-width: 900px) {
		.wrapper {
			grid-template-columns: minmax(0, 1fr);
			width: 100%;
		}

		.sidebar {
			flex-direction: row;
			overflow-x: auto;
			max-width: 100%;
			box-sizing: border-box;
			padding: 8px 10px;
		}

		.content.has-content {
			border-left: 0;
			border-top: 1px solid #e2e8f0;
		}

		pre {
			max-height: 45vh;
		}
	}
</style>
