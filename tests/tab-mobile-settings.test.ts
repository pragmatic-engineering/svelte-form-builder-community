import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { tick } from 'svelte';
import TabHeader from '#lib/Tabs/TabHeader.svelte';
import DropdownMenu from '#lib/Utils/MiscComponents/DropdownMenu.svelte';
import BuildTools from '#lib/Tools/BuildTools.svelte';
import {
	mainDefinition,
	opts,
	optionsProcessorStore,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import type { FormDefinition } from '#lib/Utils/types';

function definition(): FormDefinition[] {
	return [
		{
			tab: {
				id: 'one',
				label: 'One',
				tabOrder: 1,
				dataAttributes: [{ label: 'Custom 2', name: 'custom2', value: true }]
			},
			rows: []
		},
		{
			tab: { id: 'two', label: 'Two', tabOrder: 2 },
			rows: []
		}
	];
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	opts.set({
		activeTabOrderValue: 1,
		confirmRemoveTab: false,
		styling: {},
		tabDataAttributes: [{ label: 'Custom 2', name: 'custom2', value: true }],
		disabledBuildTools: {}
	} as never);
	mainDefinition.set(definition());
	tabPropertiesOpen.set(false);
	view.set('build');
	optionsProcessorStore.set({
		ReLoadDefinition: vi.fn().mockResolvedValue(undefined)
	} as never);
});

describe('Tab settings (mobile and desktop)', () => {
	it('shows always-visible tab settings and delete buttons outside the scrollable tab strip', () => {
		const { container } = render(TabHeader);
		const settings = container.querySelector('button[aria-label="Tab settings"]');
		const remove = container.querySelector('button[aria-label="Delete tab"]');
		expect(settings).toBeTruthy();
		expect(remove).toBeTruthy();
		expect(settings?.closest('ul')).toBeNull();
	});

	it('opens a single tab properties panel, renames live, toggles data attributes, and closes', async () => {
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

		const dataLabel = [...container.querySelectorAll('.propertyPanel label')].find(
			(label) => label.textContent?.trim() === 'Custom 2'
		) as HTMLLabelElement;
		const dataInput = container.querySelector(
			`input[id="${dataLabel.htmlFor}"]`
		) as HTMLInputElement;
		expect(dataInput.checked).toBe(true);
		await fireEvent.click(dataInput);
		await waitFor(() => {
			expect(get(mainDefinition)[0].tab?.dataAttributes?.[0].value).toBe(false);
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

	it('keeps DropdownMenu open on touch pointerleave and closes it on mouse pointerleave', async () => {
		const { container } = render(DropdownMenu, { props: { triggerLabel: 'Test menu' } });
		const trigger = container.querySelector('button[aria-label="Test menu"]') as HTMLButtonElement;
		await fireEvent.click(trigger);
		const section = container.querySelector('.dropdown') as HTMLElement;
		const menu = container.querySelector('.dropdown-content') as HTMLElement;
		expect(menu.classList.contains('show')).toBe(true);

		const touchLeave = new Event('pointerleave');
		Object.defineProperty(touchLeave, 'pointerType', { value: 'touch' });
		section.dispatchEvent(touchLeave);
		await tick();
		expect(menu.classList.contains('show')).toBe(true);

		const mouseLeave = new Event('pointerleave');
		Object.defineProperty(mouseLeave, 'pointerType', { value: 'mouse' });
		section.dispatchEvent(mouseLeave);
		await tick();
		expect(menu.classList.contains('show')).toBe(false);
	});
});

describe('BuildTools import', () => {
	it('imports a definition file and resets the file input safely', async () => {
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
		const { container } = render(BuildTools, {
			props: { contentData: '', customContentData: '' }
		});
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		const file = {
			text: async () => '{"formDefinition":[]}'
		} as unknown as File;
		Object.defineProperty(input, 'files', { value: [file], configurable: true });
		await fireEvent.change(input);
		const processor = get(optionsProcessorStore) as unknown as {
			ReLoadDefinition: ReturnType<typeof vi.fn>;
		};
		await waitFor(() => {
			expect(processor.ReLoadDefinition).toHaveBeenCalledWith({ formDefinition: [] });
		});
		expect(confirmSpy).toHaveBeenCalled();
		expect(input.value).toBe('');
	});
});
