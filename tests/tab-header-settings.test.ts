import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import TabHeader from '#lib/Tabs/TabHeader.svelte';
import { mainDefinition, opts, tabPropertiesOpen, view } from '#lib/Utils/store';
import type { FormDefinition } from '#lib/Utils/types';

function definitions(): FormDefinition[] {
	return [
		{ tab: { id: 'one', label: 'One', tabOrder: 1 }, rows: [] },
		{ tab: { id: 'two', label: 'Two', tabOrder: 2 }, rows: [] }
	];
}

beforeEach(() => {
	localStorage.clear();
	mainDefinition.set(definitions());
	opts.set({
		activeTabOrderValue: 1,
		confirmRemoveTab: false,
		styling: {},
		tabDataAttributes: [{ label: 'Custom 2', name: 'custom2', value: true }]
	} as never);
	tabPropertiesOpen.set(false);
	view.set('build');
});

describe('TabHeader active tab actions', () => {
	it('shows always-visible tab settings and delete buttons outside the scrollable tab list', () => {
		const { container } = render(TabHeader);
		const settings = container.querySelector('button[aria-label="Tab settings"]');
		const remove = container.querySelector('button[aria-label="Delete tab"]');
		expect(settings).toBeTruthy();
		expect(remove).toBeTruthy();
		expect(settings?.closest('ul')).toBeNull();
	});

	it('opens one tab properties panel, renames the tab live, and closes with Escape and the close button', async () => {
		const { container } = render(TabHeader);
		const settings = container.querySelector('button[aria-label="Tab settings"]') as HTMLButtonElement;
		await fireEvent.click(settings);
		await waitFor(() => {
			expect(container.querySelectorAll('.propertyPanel')).toHaveLength(1);
		});

		const labelInput = container.querySelector('.propertyPanel input[type="text"]') as HTMLInputElement;
		expect(labelInput).toBeTruthy();
		await fireEvent.input(labelInput, { target: { value: 'Renamed' } });
		await waitFor(() => {
			expect(get(mainDefinition)[0].tab?.label).toBe('Renamed');
			expect(container.querySelector('[role="tab"]')?.textContent?.trim()).toBe('Renamed');
		});

		await fireEvent.keyDown(window, { key: 'Escape' });
		await waitFor(() => {
			expect(get(tabPropertiesOpen)).toBe(false);
		});

		await fireEvent.click(settings);
		await waitFor(() => {
			expect(get(tabPropertiesOpen)).toBe(true);
		});
		const close = container.querySelector(
			'button[aria-label="Close tab properties"]'
		) as HTMLButtonElement;
		await fireEvent.click(close);
		await waitFor(() => {
			expect(get(tabPropertiesOpen)).toBe(false);
		});
	});

	it('deletes the active tab from the action bar and keeps a single remaining tab active', async () => {
		const { container } = render(TabHeader);
		const remove = container.querySelector('button[aria-label="Delete tab"]') as HTMLButtonElement;
		await fireEvent.click(remove);
		await waitFor(() => {
			expect(get(mainDefinition)).toHaveLength(1);
			expect(get(mainDefinition)[0].tab?.label).toBe('Two');
			expect(get(opts).activeTabOrderValue).toBe(2);
		});
	});
});
