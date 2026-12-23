<script lang="ts" context="module">
	export interface HeaderLinks {
		text: string;
		value: string;
		onClick?: () => any;
		hidden?: boolean;
	}
</script>

<script lang="ts">
	import { opts } from '#lib/Utils/store';

	export let links: HeaderLinks[];
	export let selectedValue: string;
	export let height: string = '40px';
	export let gap: string = '8px';
	export let fontSize: string = '';
</script>

<div
	class="header"
	style:height
	style:gap
	style:font-size={fontSize}
	style:background={$opts.styling?.header?.css?.background ?? 'unset'}
	style:border={$opts.styling?.header?.css?.border ?? 'unset'}
>
	<div class="menu">
		<slot />
	</div>

	{#each links as item}
		<button
			type="button"
			class="header-link"
			class:header-active={selectedValue == item.value}
			style:display={item.hidden ? 'none' : ''}
			aria-current={selectedValue == item.value ? 'page' : undefined}
			on:click={() => {
				selectedValue = item.value;
				item.onClick?.();
			}}
		>
			{item.text}
		</button>
	{/each}
	<div class="spacer"></div>
</div>

<style>
	.header {
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 40px;
		padding: 0 10px;
		box-sizing: border-box;
		text-transform: uppercase;
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.04em;
		overflow-x: auto;
		scrollbar-width: thin;
		user-select: none;
	}

	.spacer {
		flex-grow: 1;
	}

	.menu {
		display: flex;
		align-items: center;
		padding-right: 4px;
		flex: 0 0 auto;
	}

	.header-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: 0 0 auto;
		min-height: 32px;
		padding: 6px 10px;
		border: 0;
		border-radius: 7px;
		background: transparent;
		color: var(--sfb-text-muted, #475569);
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		cursor: pointer;
		white-space: nowrap;
	}

	.header-link:hover {
		background: var(--sfb-surface-alt, rgba(15, 23, 42, 0.06));
		color: var(--sfb-text, #0f172a);
	}

	.header-link:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}

	.header-active {
		color: var(--sfb-accent, #1d4ed8);
		background: var(--sfb-accent-soft, rgba(37, 99, 235, 0.1));
		box-shadow: inset 0 -2px 0 var(--sfb-accent, #2563eb);
	}

	@media (max-width: 900px) {
		.header {
			padding: 0 6px;
			min-height: 44px;
		}

		.header-link {
			min-height: 40px;
			padding: 8px 10px;
		}
	}
</style>
