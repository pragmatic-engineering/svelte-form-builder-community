<script lang="ts">
	import Icon, { type IconType } from '#lib/Utils/MiscComponents/Icon.svelte';

	export let title = '';
	export let icon: IconType = 'VerticalMenu';
	export let menuOpen = false;
	export let showRight = '';
	export let triggerLabel = '';

	let container: HTMLElement;

	function handleWindowPointerDown(event: PointerEvent) {
		if (!menuOpen) {
			return;
		}
		if (container && event.target instanceof Node && container.contains(event.target)) {
			return;
		}
		menuOpen = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && menuOpen) {
			menuOpen = false;
		}
	}
</script>

<svelte:window on:pointerdown={handleWindowPointerDown} on:keydown={handleKeydown} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<section
	class="dropdown"
	{title}
	bind:this={container}
	on:pointerleave={(event) => {
		// Touch pointers leave the element before the synthesized click fires.
		// Only mouse hover should close the menu.
		if (event.pointerType === 'mouse') {
			menuOpen = false;
		}
	}}
>
	<button
		type="button"
		class="dropdown-trigger"
		aria-label={triggerLabel || undefined}
		aria-haspopup="true"
		aria-expanded={menuOpen}
		on:click|stopPropagation={() => (menuOpen = !menuOpen)}
	>
		<Icon type={icon} />
	</button>

	<div class:show={menuOpen} class="dropdown-content" style:right={menuOpen ? showRight : ''}>
		<slot />
	</div>
</section>

<style>
	.dropdown {
		display: inline-block;
		cursor: pointer;
	}

	.dropdown-trigger {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 4px;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	.dropdown-trigger:hover {
		background: rgba(15, 23, 42, 0.06);
	}

	.dropdown-trigger:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.dropdown-content {
		padding: 7px;
		display: none;
		position: absolute;
		background-color: var(--svelte-fb-root-dropdown-background-color);
		color: var(--svelte-fb-root-color);
		border: 1px solid #ddd;
		z-index: 20;
	}

	.show {
		display: block;
	}

	@media (max-width: 900px) {
		.dropdown-trigger {
			min-width: 40px;
			min-height: 40px;
		}
	}
</style>
