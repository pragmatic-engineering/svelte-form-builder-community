import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import TabHeader from '#lib/Tabs/TabHeader.svelte';
import QuickMenu from '#lib/Tabs/QuickMenu.svelte';
import { TabManager } from '#lib/Tabs/TabManager';
import { DragNDropTabs } from '#lib/Tabs/DragNDrop';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import { RenderManager } from '#lib/lib/RenderManager';
import { OptionsProcessor } from '#lib/lib/OptionsProcessor';
import { validateDefinitions } from '#lib/lib/Validation';
import { CScope, LibraryPrefix } from '#lib/Utils/Utils';
import {
	componentInstances,
	importedComponents,
	mainDefinition,
	opts,
	optionsProcessorStore,
	reloadConditions,
	selectedField,
	showPropertyPanel,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import type { Field, FormDefinition, FormTab } from '#lib/Utils/types';

function field(id: string, value = ''): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id, value },
		labelAttributes: { label: id.toUpperCase() }
	};
}

function definition(id: string, label: string, tabOrder: number, fields: Field[] = []): FormDefinition {
	return {
		tab: { id, label, tabOrder },
		rows: fields.length ? [{ rowID: 1, fields }] : []
	};
}

function threeTabs(): FormDefinition[] {
	return [
		definition('one', 'One', 1, [field('a', 'A')]),
		definition('two', 'Two', 2, [field('b', 'B')]),
		definition('three', 'Three', 3, [field('c', 'C')])
	];
}

function textComponentOptions(extra: Record<string, unknown> = {}) {
	return {
		component: {},
		componentOptions: {
			componentName: 'Text' as const,
			htmlAttributes: { required: false, class: '' },
			dataAttributes: [],
			...extra
		}
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	mainDefinition.set(threeTabs());
	opts.set({
		activeTabOrderValue: 1,
		confirmRemoveTab: false,
		enableTabs: true,
		styling: {},
		tabDataAttributes: [],
		builderAPIEvents: {}
	} as never);
	importedComponents.set([textComponentOptions()] as never);
	componentInstances.set({});
	tabPropertiesOpen.set(false);
	view.set('build');
	selectedField.set(null);
	showPropertyPanel.set(false);
	reloadConditions.set(false);
	optionsProcessorStore.set({ ReLoadDefinition: vi.fn().mockResolvedValue(undefined) } as never);
});

afterEach(() => {
	document.body.innerHTML = '';
	vi.restoreAllMocks();
});

describe('TabManager multiple tabs', () => {
	it('adds a new tab with a unique id and order after deleting a tab', () => {
		const onTabAdded = vi.fn();
		opts.update((current) => ({ ...current, builderAPIEvents: { onTabAdded } }));

		TabManager.deleteTab(get(mainDefinition)[0].tab!);
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['two', 'three']);

		TabManager.addTab();
		const tabs = get(mainDefinition);
		expect(tabs.map((item) => item.tab?.id)).toEqual(['two', 'three', '4']);
		expect(tabs[2].tab).toMatchObject({ id: '4', label: '4', tabOrder: 4 });
		expect(get(opts).activeTabOrderValue).toBe(4);
		expect(onTabAdded).toHaveBeenCalledWith(expect.objectContaining({ id: '4', tabOrder: 4 }));
	});

	it('handles deleting every tab and adding tabs again without duplicate ids', () => {
		while (get(mainDefinition).length) {
			TabManager.deleteTab(get(mainDefinition)[0].tab!);
		}
		expect(get(mainDefinition)).toEqual([]);
		expect(get(opts).activeTabOrderValue).toBe(1);
		expect(TabManager.getActiveTabDefinition()).toBeUndefined();

		TabManager.addTab();
		TabManager.addTab();
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['1', '2']);
		expect(get(mainDefinition).map((item) => item.tab?.tabOrder)).toEqual([1, 2]);
		expect(get(opts).activeTabOrderValue).toBe(2);
	});

	it('uses the highest tab order + 1 and skips an existing id collision', () => {
		mainDefinition.set([
			definition('2', 'Two', 1),
			definition('higher', 'Higher', 5)
		]);
		TabManager.addTab();
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['2', 'higher', '6']);
		expect(get(mainDefinition)[2].tab?.tabOrder).toBe(6);
	});

	it('merges configured tab data attributes without overriding existing values', () => {
		opts.update((current) => ({
			...current,
			tabDataAttributes: [
				{ label: 'Custom', name: 'custom', value: true },
				{ label: 'Other', name: 'other', value: 'x' }
			],
			toastOptions: { duration: 123 }
		}));
		const existingTab = {
			id: 'existing',
			label: 'Existing',
			tabOrder: 1,
			dataAttributes: [{ label: 'Custom', name: 'custom', value: false }]
		};
		TabManager.MergeTabAttributes(existingTab);
		expect(existingTab.dataAttributes).toEqual([
			{ label: 'Custom', name: 'custom', value: false },
			{ label: 'Other', name: 'other', value: 'x' }
		]);

		mainDefinition.set([{ tab: existingTab, rows: [] }]);
		TabManager.addTab();
		const newTab = get(mainDefinition)[1].tab!;
		expect(newTab.dataAttributes).toEqual([
			{ label: 'Custom', name: 'custom', value: true },
			{ label: 'Other', name: 'other', value: 'x' }
		]);
		expect(get(opts).toastOptions).toEqual({ duration: 123 });
	});

	it('safely ignores missing tab attributes', () => {
		opts.update((current) => ({ ...current, tabDataAttributes: undefined }));
		expect(() => TabManager.MergeTabAttributes(undefined)).not.toThrow();
		const tab: FormTab = { id: 'plain', label: 'Plain', tabOrder: 1 };
		expect(() => TabManager.MergeTabAttributes(tab)).not.toThrow();
		expect(tab.dataAttributes).toBeUndefined();
	});

	it('deletes a tab passed as a copy by matching its id, and ignores unknown tabs', () => {
		const onTabDeleted = vi.fn();
		opts.update((current) => ({ ...current, builderAPIEvents: { onTabDeleted } }));
		const tabTwo = get(mainDefinition)[1].tab!;
		TabManager.deleteTab({ ...tabTwo });
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['one', 'three']);
		expect(onTabDeleted).toHaveBeenCalledOnce();

		onTabDeleted.mockClear();
		TabManager.deleteTab({ ...tabTwo });
		expect(get(mainDefinition)).toHaveLength(2);
		expect(onTabDeleted).not.toHaveBeenCalled();
	});

	it('activates tabs and emits onTabChanged only when the active tab changes', () => {
		const onTabChanged = vi.fn();
		opts.update((current) => ({ ...current, builderAPIEvents: { onTabChanged } }));

		TabManager.activateTab(2);
		expect(get(opts).activeTabOrderValue).toBe(2);
		expect(TabManager.getActiveTabDefinition().tab?.id).toBe('two');
		expect(onTabChanged).toHaveBeenCalledWith(expect.objectContaining({ tab: expect.objectContaining({ id: 'two' }) }));

		TabManager.activateTab(2);
		TabManager.activateTab(undefined);
		expect(onTabChanged).toHaveBeenCalledTimes(1);
		expect(get(opts).activeTabOrderValue).toBe(2);
		expect(TabManager.numTabs()).toBe(3);
	});

	it('respects confirmation when deleting a tab', () => {
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
		TabManager.deleteTab(get(mainDefinition)[0].tab!, true);
		expect(confirmSpy).toHaveBeenCalled();
		expect(get(mainDefinition)).toHaveLength(3);

		confirmSpy.mockReturnValue(true);
		TabManager.deleteTab(get(mainDefinition)[0].tab!, true);
		expect(get(mainDefinition)).toHaveLength(2);
	});
});

describe('TabHeader multiple tabs', () => {
	it('renders every tab with active state, ids, and data attributes', () => {
		mainDefinition.update((definitions) =>
			definitions.map((item, index) =>
				index === 0
					? {
							...item,
							tab: {
								...item.tab!,
								dataAttributes: [{ name: 'section', value: 'main' }]
							}
						}
					: item
			)
		);
		const { container } = render(TabHeader);
		const tabs = [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
		expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['One', 'Two', 'Three']);
		expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
		const firstLi = tabs[0].closest('li')!;
		expect(firstLi.id).toBe(`${LibraryPrefix}-tab-One`);
		expect(firstLi.getAttribute('data-sfb-tab-id')).toBe('one');
		expect(firstLi.getAttribute('data-section')).toBe('main');
	});

	it('switches tabs by click and keyboard and emits tab change events', async () => {
		const onTabChanged = vi.fn();
		opts.update((current) => ({ ...current, builderAPIEvents: { onTabChanged } }));
		const { container } = render(TabHeader);
		const tabs = [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];

		await fireEvent.click(tabs[1]);
		await waitFor(() => expect(get(opts).activeTabOrderValue).toBe(2));
		expect(TabManager.getActiveTabDefinition().tab?.id).toBe('two');
		expect(tabs[1].getAttribute('aria-selected')).toBe('true');

		await fireEvent.keyDown(tabs[2], { key: 'Enter' });
		await waitFor(() => expect(get(opts).activeTabOrderValue).toBe(3));
		await fireEvent.keyDown(tabs[0], { key: ' ' });
		await waitFor(() => expect(get(opts).activeTabOrderValue).toBe(1));
		expect(onTabChanged).toHaveBeenCalledTimes(3);
	});

	it('adds tabs from the add button and keeps ids unique', async () => {
		const { container } = render(TabHeader);
		const addButton = container.querySelector('button[aria-label="Add tab"]') as HTMLButtonElement;
		await fireEvent.click(addButton);
		await waitFor(() => expect(get(mainDefinition)).toHaveLength(4));
		expect(get(mainDefinition)[3].tab?.id).toBe('4');
		expect(get(opts).activeTabOrderValue).toBe(4);
		await waitFor(() => {
			const tabs = [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
			expect(tabs).toHaveLength(4);
			expect(tabs[3].textContent?.trim()).toBe('4');
			expect(tabs[3].getAttribute('aria-selected')).toBe('true');
		});

		await fireEvent.click(addButton);
		await waitFor(() => expect(get(mainDefinition)).toHaveLength(5));
		expect(new Set(get(mainDefinition).map((item) => item.tab?.id)).size).toBe(5);
	});

	it('deletes the active tab, updates the remaining active tab, and can recreate a tab after deleting all', async () => {
		const { container } = render(TabHeader);
		const remove = container.querySelector('button[aria-label="Delete tab"]') as HTMLButtonElement;

		await fireEvent.click(remove);
		await waitFor(() => expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['two', 'three']));
		expect(get(opts).activeTabOrderValue).toBe(2);

		await fireEvent.click(remove);
		await waitFor(() => expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['three']));
		expect(get(opts).activeTabOrderValue).toBe(3);

		await fireEvent.click(remove);
		await waitFor(() => expect(get(mainDefinition)).toEqual([]));
		expect(get(opts).activeTabOrderValue).toBe(1);
		expect(container.querySelector('[role="tablist"]')).toBeTruthy();

		const addButton = container.querySelector('button[aria-label="Add tab"]') as HTMLButtonElement;
		await fireEvent.click(addButton);
		await waitFor(() => expect(get(mainDefinition)).toHaveLength(1));
		expect(get(mainDefinition)[0].tab).toMatchObject({ id: '1', label: '1', tabOrder: 1 });
		expect(get(opts).activeTabOrderValue).toBe(1);
	});

	it('respects confirmRemoveTab in the header delete action', async () => {
		opts.update((current) => ({ ...current, confirmRemoveTab: true }));
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
		const { container } = render(TabHeader);
		const remove = container.querySelector('button[aria-label="Delete tab"]') as HTMLButtonElement;

		await fireEvent.click(remove);
		expect(confirmSpy).toHaveBeenCalled();
		expect(get(mainDefinition)).toHaveLength(3);

		confirmSpy.mockReturnValue(true);
		await fireEvent.click(remove);
		await waitFor(() => expect(get(mainDefinition)).toHaveLength(2));
	});

	it('updates the properties panel when switching tabs while it is open', async () => {
		const { container } = render(TabHeader);
		const settings = container.querySelector('button[aria-label="Tab settings"]') as HTMLButtonElement;
		await fireEvent.click(settings);
		await waitFor(() => expect(container.querySelector('.propertyPanel')).toBeTruthy());

		const tabs = [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
		await fireEvent.click(tabs[1]);
		await waitFor(() => {
			expect(get(opts).activeTabOrderValue).toBe(2);
			expect(tabs[1].getAttribute('aria-selected')).toBe('true');
		});

		await waitFor(() => {
			const inputs = [...container.querySelectorAll('.propertyPanel input[type="text"]')] as HTMLInputElement[];
			expect(inputs.some((input) => input.value === 'Two')).toBe(true);
		});
		const inputs = [...container.querySelectorAll('.propertyPanel input[type="text"]')] as HTMLInputElement[];
		const labelInput = inputs.find((input) => input.value === 'Two') as HTMLInputElement;
		await fireEvent.input(labelInput, { target: { value: 'Second Renamed' } });
		await waitFor(() => {
			expect(get(mainDefinition)[1].tab?.label).toBe('Second Renamed');
			expect(get(mainDefinition)[0].tab?.label).toBe('One');
		});
	});

	it('hides tab controls in settings/conditions views and hides add/action buttons in preview', () => {
		view.set('settings');
		const settingsRender = render(TabHeader);
		expect(settingsRender.container.querySelector('[role="tablist"]')).toBeNull();
		settingsRender.unmount();

		view.set('conditions');
		const conditionsRender = render(TabHeader);
		expect(conditionsRender.container.querySelector('[role="tablist"]')).toBeNull();
		conditionsRender.unmount();

		view.set('preview');
		const previewRender = render(TabHeader);
		expect(previewRender.container.querySelectorAll('[role="tab"]')).toHaveLength(3);
		expect(previewRender.container.querySelector('button[aria-label="Add tab"]')).toBeNull();
		expect(previewRender.container.querySelector('button[aria-label="Delete tab"]')).toBeNull();
		expect(previewRender.container.querySelector('button[aria-label="Tab settings"]')).toBeNull();
	});

	it('disables tab dragging when disableDragNDropTabs is set', async () => {
		const firstRender = render(TabHeader);
		const firstLi = firstRender.container.querySelector('[data-sfb-tab-id="one"]') as HTMLElement;
		expect(firstLi.getAttribute('draggable')).toBe('true');
		firstRender.unmount();

		opts.update((current) => ({ ...current, disableDragNDropTabs: true }));
		const disabledRender = render(TabHeader);
		const disabledLi = disabledRender.container.querySelector('[data-sfb-tab-id="one"]') as HTMLElement;
		expect(disabledLi.getAttribute('draggable')).toBe('false');
	});
});

describe('Tab QuickMenu', () => {
	it('toggles tab properties and deletes the given tab', async () => {
		const tabTwo = get(mainDefinition)[1].tab!;
		const { container } = render(QuickMenu, { props: { tab: tabTwo } });
		const settings = container.querySelector('button[aria-label="Tab settings"]') as HTMLButtonElement;
		await fireEvent.click(settings);
		expect(get(tabPropertiesOpen)).toBe(true);
		await fireEvent.click(settings);
		expect(get(tabPropertiesOpen)).toBe(false);

		const remove = container.querySelector('button[aria-label="Delete tab"]') as HTMLButtonElement;
		await fireEvent.click(remove);
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['one', 'three']);
	});
});

describe('Tab drag reorder', () => {
	it('tracks drag state and reorders definitions from the rendered tab order', () => {
		const dragImage = document.createElement('div');
		dragImage.id = CScope('tabdragimage');
		document.body.appendChild(dragImage);

		const list = document.createElement('ul');
		const elements = ['one', 'two', 'three'].map((id) => {
			const li = document.createElement('li');
			li.setAttribute('data-sfb-tab-id', id);
			list.appendChild(li);
			return li;
		});
		document.body.appendChild(list);

		const dnd = new DragNDropTabs();
		const tabThree = get(mainDefinition)[2].tab!;
		const setDragImage = vi.fn();
		const dragStart = {
			target: elements[2],
			dataTransfer: { setDragImage }
		} as unknown as DragEvent;
		dnd.tabDragStart(dragStart, tabThree);
		expect(elements[2].classList.contains('isDraggingTab')).toBe(true);
		expect(setDragImage).toHaveBeenCalledWith(dragImage, 16, 16);

		// Reorder the DOM to Three, One, Two.
		list.appendChild(elements[2]);
		list.appendChild(elements[0]);
		list.appendChild(elements[1]);
		dnd.tabDragEnd({} as DragEvent, tabThree);
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['three', 'one', 'two']);
		expect(elements[2].classList.contains('isDraggingTab')).toBe(false);
	});

	it('does not replace definitions when the DOM tab list is incomplete', () => {
		const list = document.createElement('ul');
		const li = document.createElement('li');
		li.setAttribute('data-sfb-tab-id', 'one');
		list.appendChild(li);
		document.body.appendChild(list);
		const before = get(mainDefinition).map((item) => item.tab?.id);

		const dnd = new DragNDropTabs();
		dnd.tabDragEnd({} as DragEvent, get(mainDefinition)[0].tab);
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(before);
	});
});

describe('Multiple tabs with definitions, validation, serialization, and conditions', () => {
	it('exports and reimports all tabs with their field state and conditions', async () => {
		const before = get(mainDefinition);
		opts.update((current) => ({ ...current, conditions: undefined }));
		const exported = JSON.parse(DefinitionManager.getData(0));
		expect(exported.formDefinition).toHaveLength(3);
		expect(exported.formDefinition.map((item: FormDefinition) => item.tab?.id)).toEqual([
			'one',
			'two',
			'three'
		]);
		expect(
			exported.formDefinition.flatMap((item: FormDefinition) =>
				item.rows.flatMap((row) => row.fields.map((f) => f.htmlAttributes.value))
			)
		).toEqual(['A', 'B', 'C']);
		expect(before[0].rows[0].fields[0].htmlAttributes.value).toBe('A');

		const processor = new OptionsProcessor(get(opts));
		await processor.ReLoadDefinition({
			...exported,
			conditions: [
				{
					id: 'cond-1',
					priority: 1,
					matchOn: 0,
					terms: [{ id: 'term-1', fieldName: 'a', field: before[0].rows[0].fields[0], termOperator: 0 }],
					actions: []
				}
			]
		});
		expect(get(mainDefinition).map((item) => item.tab?.id)).toEqual(['one', 'two', 'three']);
		expect(get(mainDefinition).map((item) => item.tab?.label)).toEqual(['One', 'Two', 'Three']);
		expect(get(reloadConditions)).toBe(true);
	});

	it('serializes current values for fields on every tab', async () => {
		componentInstances.set({
			a: { $set: vi.fn() },
			b: { $set: vi.fn() },
			c: { $set: vi.fn() }
		} as never);
		const serialized = JSON.parse(await RenderManager.serialize());
		expect(serialized).toEqual([
			{ name: 'a', componentName: 'Text', value: 'A' },
			{ name: 'b', componentName: 'Text', value: 'B' },
			{ name: 'c', componentName: 'Text', value: 'C' }
		]);
	});

	it('validates component definitions across every tab', () => {
		importedComponents.set([
			textComponentOptions({
				validateDefinition: ({ field: fieldInfo }: { field: Field }) =>
					['a', 'c'].includes(fieldInfo.htmlAttributes.id as string)
						? { field: fieldInfo, errors: [`invalid ${fieldInfo.htmlAttributes.id}`] }
						: undefined
			})
		] as never);
		componentInstances.set({
			a: { validateDefinition: () => ({ field: get(mainDefinition)[0].rows[0].fields[0], errors: ['instance a'] }) },
			b: {},
			c: { validateDefinition: () => ({ field: get(mainDefinition)[2].rows[0].fields[0], errors: ['instance c'] }) }
		} as never);
		expect(validateDefinitions().flatMap((result) => result.errors)).toEqual([
			'invalid a',
			'instance a',
			'invalid c',
			'instance c'
		]);
	});
});
