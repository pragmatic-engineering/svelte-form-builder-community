<script lang="ts">
	import { opts } from '#lib/Utils/store';
	import { onMount } from 'svelte';

	let top = '40px';
	onMount(() => {
		const header = document.querySelector('.svelte-fb-main-header') as HTMLElement | null;
		if (!header) {
			return;
		}
		const mainHeaderCoords = header.getBoundingClientRect();
		top = `${mainHeaderCoords.y + mainHeaderCoords.height}px`;
	});
</script>

<div
	class="propertyPanel"
	style:top={$opts.styling?.propertyPanel?.propertyPanelTop ?? top}
	style:background={$opts.styling?.propertyPanel?.propertyPanelBackground}
>
	<slot />
</div>

<style>
	.propertyPanel {
		bottom: 0;
		width: clamp(320px, 30vw, 420px);
		position: fixed;
		z-index: 99;
		right: 0;
		box-sizing: border-box;
		border-left: 1px solid #d7dde5;
		border-top: 1px solid #d7dde5;
		box-shadow: -8px 0 24px rgba(15, 23, 42, 0.08);
		overflow: hidden;
	}

	.propertyPanel :global(.propertyPanelHeader) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 10px 12px;
		border-bottom: 1px solid #e2e8f0;
		font-weight: 600;
		user-select: none;
	}

	.propertyPanel :global(.property-close-button) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: #475569;
		cursor: pointer;
	}

	.propertyPanel :global(.property-close-button:hover) {
		background: #f1f5f9;
	}

	.propertyPanel :global(.property-close-button:focus-visible) {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.propertyPanel :global(.properties) {
		padding: 12px;
		height: calc(100% - 50px);
		box-sizing: border-box;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.propertyPanel :global(.generalProperties) {
		display: flex;
		flex-direction: column;
		margin-bottom: 10px;
	}

	.propertyPanel :global(* [contenteditable]) {
		cursor: text;
		color: #0f172a;
		background-color: white;
		border: 1px solid #cbd5e1;
		border-radius: 6px;
		padding: 7px 9px;
		min-height: 34px;
		box-sizing: border-box;
	}

	.propertyPanel :global(input),
	.propertyPanel :global(select),
	.propertyPanel :global(textarea) {
		min-height: 34px;
		box-sizing: border-box;
		border: 1px solid #cbd5e1;
		border-radius: 6px;
		padding: 6px 8px;
		background: #fff;
		color: #0f172a;
		font: inherit;
	}

	.propertyPanel :global(input:hover),
	.propertyPanel :global(* [contenteditable]:hover) {
		border-color: #94a3b8;
	}

	.propertyPanel :global(input:focus-visible),
	.propertyPanel :global(select:focus-visible),
	.propertyPanel :global(textarea:focus-visible),
	.propertyPanel :global(* [contenteditable]:focus-visible) {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	@media (max-width: 900px) {
		.propertyPanel {
			top: auto !important;
			left: 0;
			right: 0;
			bottom: 0;
			width: 100%;
			height: min(88vh, 760px);
			border-left: 0;
			border-top: 1px solid #d7dde5;
			border-radius: 16px 16px 0 0;
			box-shadow: 0 -12px 32px rgba(15, 23, 42, 0.2);
			z-index: 121;
		}

		.propertyPanel :global(.propertyPanelHeader) {
			padding: 12px 16px;
		}

		.propertyPanel :global(.property-close-button) {
			width: 40px;
			height: 40px;
		}

		.propertyPanel :global(.properties) {
			padding: 12px 16px calc(24px + env(safe-area-inset-bottom));
			height: calc(100% - 54px);
		}

		.propertyPanel :global(input),
		.propertyPanel :global(select),
		.propertyPanel :global(textarea),
		.propertyPanel :global(* [contenteditable]) {
			font-size: 16px;
			min-height: 44px;
		}
	}
</style>
