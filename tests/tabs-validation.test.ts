import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { OptionsProcessor } from '#lib/lib/OptionsProcessor';
import { TabManager } from '#lib/Tabs/TabManager';
import { RenderManager } from '#lib/lib/RenderManager';
import { validateDefinitions, validateStandardHtmlAttributes, validateUserInputs } from '#lib/lib/Validation';
import {
	componentInstances,
	importedComponents,
	mainDefinition,
	opts,
	selectedField,
	showPropertyPanel,
	view
} from '#lib/Utils/store';
import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
import { RenderAPI } from '#lib/lib/API/RenderAPI';
import type { Field, FormDefinition } from '#lib/Utils/types';

function field(id: string, extra: Partial<Field> = {}): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id },
		labelAttributes: { label: id.toUpperCase() },
		...extra
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	opts.set({ activeTabOrderValue: 1, confirmRemoveTab: false } as never);
	mainDefinition.set([
		{
			tab: { id: 'one', label: 'One', tabOrder: 1 },
			rows: [{ rowID: 1, fields: [field('first')] }]
		},
		{
			tab: { id: 'two', label: 'Two', tabOrder: 2 },
			rows: [{ rowID: 1, fields: [field('second')] }]
		}
	]);
	importedComponents.set([
		{
			component: {},
			componentOptions: {
				componentName: 'Text',
				htmlAttributes: { required: false, class: '' },
				dataAttributes: []
			}
		}
	]);
	componentInstances.set({});
});

describe('OptionsProcessor', () => {
	it('loads defaults, applies the selected theme, and keeps conditions available', () => {
		const options = {
			theme: 'Dark',
			formDefinition: [],
			view: 'preview'
		} as never;
		OptionsProcessor.loadDefaults(options);
		const loaded = get(opts);
		expect(loaded.activeTabOrderValue).toBe(1);
		expect(loaded.enableTabs).toBe(true);
		expect(loaded.confirmRemoveField).toBe(true);
		expect(loaded.confirmRemoveTab).toBe(true);
		expect(loaded.disabledViews?.conditions).toBeUndefined();
		expect(loaded.styling?.root?.css?.background).toBe('#0f172a');
		expect(get(view)).toBe('preview');
	});

	it('preserves explicit styling and building options', () => {
		const custom = { root: { css: { color: '#123456' } } };
		OptionsProcessor.loadDefaults({ styling: custom } as never);
		expect(get(opts).styling).toEqual(custom);
		expect(get(opts).formDefinition).toEqual([]);
	});

	it('reloads an imported definition after the options store object is replaced', async () => {
		OptionsProcessor.loadDefaults({ formDefinition: [] } as never);
		const processor = new OptionsProcessor(get(opts));
		opts.update((current) => ({ ...current, toastOptions: { enabled: true, duration: 1000 } }));
		await processor.ReLoadDefinition({
			formDefinition: [
				{
					tab: { id: 'imported', label: 'Imported', tabOrder: 1 },
					rows: [
						{
							rowID: 1,
							fields: [field('imported-field', { labelAttributes: { label: 'Imported Field' } })]
						}
					]
				}
			]
		} as never);
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(mainDefinition)[0].tab?.label).toBe('Imported');
		expect(get(mainDefinition)[0].rows[0].fields[0].htmlAttributes.id).toBe('imported-field');
	});
});

describe('TabManager', () => {
	it('adds tabs using the next order, merges attributes, and activates them', () => {
		const onTabAdded = vi.fn();
		opts.update((o) => ({
			...o,
			activeTabOrderValue: 1,
			tabDataAttributes: [{ label: 'Custom', name: 'custom', value: true }],
			builderAPIEvents: { onTabAdded }
		}));
		TabManager.addTab();
		expect(get(mainDefinition)).toHaveLength(3);
		expect(get(opts).activeTabOrderValue).toBe(3);
		expect(get(mainDefinition)[2].tab?.dataAttributes?.[0].name).toBe('custom');
		expect(onTabAdded).toHaveBeenCalledOnce();
	});

	it('activates tabs and emits tab changed', () => {
		const onTabChanged = vi.fn();
		opts.update((o) => ({ ...o, builderAPIEvents: { onTabChanged } }));
		TabManager.activateTab(2);
		expect(get(opts).activeTabOrderValue).toBe(2);
		expect(TabManager.getActiveTabDefinition().tab?.id).toBe('two');
		expect(onTabChanged).toHaveBeenCalledWith(expect.objectContaining({ tab: expect.objectContaining({ id: 'two' }) }));
	});

	it('deletes a tab, activates the first remaining tab, and respects confirmation', () => {
		const onTabDeleted = vi.fn();
		opts.update((o) => ({ ...o, builderAPIEvents: { onTabDeleted } }));
		const tabTwo = get(mainDefinition)[1].tab!;
		TabManager.deleteTab(tabTwo);
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(opts).activeTabOrderValue).toBe(1);
		expect(onTabDeleted).toHaveBeenCalledWith(tabTwo);

		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
		TabManager.deleteTab(get(mainDefinition)[0].tab!, true);
		expect(get(mainDefinition)).toHaveLength(1);
		expect(confirmSpy).toHaveBeenCalled();
	});
});

describe('validation and render API', () => {
	it('runs component and option definition validators', () => {
		mainDefinition.set([
			{
				tab: { id: 'one', label: 'One', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [field('a', { componentName: 'Text' })] }]
			}
		]);
		importedComponents.set([
			{
				component: {},
				componentOptions: {
					componentName: 'Text',
					validateDefinition: () => ({ field: field('a'), errors: ['from options'] })
				}
			}
		]);
		componentInstances.set({
			a: { validateDefinition: () => ({ field: field('a'), errors: ['from component'] }) }
		} as never);
		const results = validateDefinitions();
		expect(results).toHaveLength(2);
		expect(results.flatMap((r) => r.errors)).toEqual(['from options', 'from component']);
	});

	it('validates standard HTML attributes', () => {
		const input = document.createElement('input');
		input.id = 'required-input';
		input.required = true;
		document.body.appendChild(input);
		const info = {
			field: field('required-input', { htmlAttributes: { id: 'required-input', required: true } }),
			row: 0,
			fieldIndex: 0,
			tab: { id: 'one' },
			componentImport: {
				component: {},
				componentOptions: { componentName: 'Text' }
			}
		} as never;
		const result = validateStandardHtmlAttributes(info);
		expect(result?.errors).toContain('REQUIRED-INPUT is required');
		input.remove();
		expect(validateStandardHtmlAttributes(info)).toBeUndefined();
	});

	it('validates rendered user inputs and serializes/reset through RenderAPI', async () => {
		mainDefinition.set([
			{
				tab: { id: 'one', label: 'One', tabOrder: 1 },
				rows: [
					{
						rowID: 1,
						fields: [
							field('first', {
								htmlAttributes: { id: 'first', name: 'first', value: 'typed' },
								defaultValue: 'default'
							})
						]
					}
				]
			}
		]);
		importedComponents.set([
			{
				component: {},
				componentOptions: {
					componentName: 'Text',
					disableStandardHTMLValidityCheck: true,
					validateUserInput: () => ({ field: field('first'), errors: ['option error'] })
				}
			}
		]);
		const customGetUserData = vi.fn().mockResolvedValue('custom');
		const customReset = vi.fn();
		componentInstances.set({
			first: {
				$set: vi.fn(),
				customGetUserData,
				customReset,
				validateUserInput: () => ({ field: field('first'), errors: ['component error'] })
			}
		} as never);
		expect(validateUserInputs().flatMap((r) => r.errors)).toEqual(['option error', 'component error']);
		const serialized = JSON.parse(await RenderManager.serialize());
		expect(serialized).toEqual([{ name: 'first', componentName: 'Text', value: 'custom' }]);
		RenderAPI.resetForm();
		expect(get(mainDefinition)[0].rows[0].fields[0].htmlAttributes.value).toBe('default');
		expect(customReset).toHaveBeenCalled();

		const fieldValue = get(mainDefinition)[0].rows[0].fields[0];
		RenderManager.setFieldUserData(fieldValue, 'next');
		expect(componentInstances).toBeTruthy();
		const standard = { ...fieldValue, htmlAttributes: { id: 'first', name: 'first', value: 'v' } };
		expect(await RenderManager.getFieldUserData(standard)).toBe('custom');
	});

	it('delegates API calls and clears data', () => {
		expect(BuilderAPI.getDefinitionData(0)).toContain('formDefinition');
		expect(BuilderAPI.getActiveTabDefinition().tab?.id).toBe('one');
		const added = BuilderAPI.addTab();
		expect(added).toBeUndefined();
		expect(get(mainDefinition)).toHaveLength(3);
		showPropertyPanel.set(true);
		selectedField.set(get(mainDefinition)[0].rows[0].fields[0]);
		BuilderAPI.clearData();
		expect(get(selectedField)).toBeNull();
		expect(get(showPropertyPanel)).toBe(false);
	});
});
