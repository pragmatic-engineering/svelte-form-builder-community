import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import TabHeader from '#lib/Tabs/TabHeader.svelte';
import Tools from '#lib/Tools/Tools.svelte';
import { OptionsProcessor } from '#lib/lib/OptionsProcessor';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import {
	importedComponents,
	mainDefinition,
	opts,
	optionsProcessorStore,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import type { Field, FormDefinition } from '#lib/Utils/types';

function field(id: string): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id },
		labelAttributes: { label: id.toUpperCase() }
	};
}

function definitions(): FormDefinition[] {
	return [
		{
			tab: { id: 'one', label: 'One', tabOrder: 1 },
			rows: [
				{ rowID: 1, fields: [field('a'), field('b')] },
				{ rowID: 2, fields: [field('c')] }
			]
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
	mainDefinition.set(definitions());
	opts.set({ activeTabOrderValue: 1, confirmRemoveTab: false } as never);
	importedComponents.set([]);
	tabPropertiesOpen.set(false);
	view.set('build');
});

describe('Tab settings', () => {
	it('opens one tab properties panel from the visible tab settings button and updates the tab label', async () => {
		const { container } = render(TabHeader);
		const settingsButton = container.querySelector(
			'button[aria-label="Tab settings"]'
		) as HTMLButtonElement;
		expect(settingsButton).toBeTruthy();
		expect(container.querySelector('.dropdown-content')).toBeNull();
		expect(container.querySelectorAll('button[aria-label="Tab settings"]')).toHaveLength(1);

		await fireEvent.click(settingsButton);
		await waitFor(() => {
			expect(get(tabPropertiesOpen)).toBe(true);
			expect(container.querySelectorAll('.propertyPanel')).toHaveLength(1);
		});

		const labelInput = container.querySelector(
			'.propertyPanel input[id$=".label"]'
		) as HTMLInputElement;
		await fireEvent.input(labelInput, { target: { value: 'Ministry' } });
		await waitFor(() => {
			expect(get(mainDefinition)[0].tab?.label).toBe('Ministry');
			expect(container.querySelector('[role="tab"]')?.textContent?.trim()).toBe('Ministry');
		});

		const closeButton = container.querySelector(
			'button[aria-label="Close tab properties"]'
		) as HTMLButtonElement;
		await fireEvent.click(closeButton);
		await waitFor(() => {
			expect(get(tabPropertiesOpen)).toBe(false);
		});
	});
});

describe('Definition reload and move reactivity', () => {
	it('reloads into the current options store object', async () => {
		const processor = new OptionsProcessor(get(opts));
		// Simulate a store update that replaces the options object (e.g. Settings changes)
		opts.update((current) => ({ ...current, toastOptions: { duration: 700 } }));
		const replacement: FormDefinition[] = [
			{ tab: { id: 'imported', label: 'Imported', tabOrder: 1 }, rows: [] }
		];
		await processor.ReLoadDefinition({ formDefinition: replacement } as never);
		expect(get(mainDefinition).map((item) => item.tab?.label)).toEqual(['Imported']);
	});

	it('returns a new definition snapshot after moving a field so the view updates', () => {
		const before = get(mainDefinition)[0];
		const movedField = before.rows[0].fields[1];
		const changed = DefinitionManager.moveFieldByDirection('one', movedField, -1);
		expect(changed).toBe(true);
		const after = get(mainDefinition)[0];
		expect(after).not.toBe(before);
		expect(after.rows[0].fields.map((item) => item.htmlAttributes.id)).toEqual(['b', 'a']);
	});
});

describe('BuildTools import', () => {
	it('reloads a selected definition file and clears the file input value', async () => {
		const reload = vi.fn().mockResolvedValue(undefined);
		optionsProcessorStore.set({ ReLoadDefinition: reload } as never);
		vi.spyOn(window, 'confirm').mockReturnValue(true);
		const { container } = render(Tools);
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		expect(input).toBeTruthy();
		const file = {
			text: async () =>
				JSON.stringify({
					formDefinition: [{ tab: { id: 'imported', label: 'Imported', tabOrder: 1 }, rows: [] }]
				})
		};
		Object.defineProperty(input, 'files', { value: [file], configurable: true });
		await fireEvent.change(input);
		await waitFor(() => {
			expect(reload).toHaveBeenCalledWith(
				expect.objectContaining({
					formDefinition: [expect.objectContaining({ tab: expect.objectContaining({ label: 'Imported' }) })]
				})
			);
		});
		expect(input.value).toBe('');
	});
});
