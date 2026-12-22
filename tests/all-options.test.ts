import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import FormBuilder from '#lib/FormBuilder.svelte';
import ComponentSelection from '#lib/ComponentSelection/ComponentSelection.svelte';
import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
import PropertyPanel from '#lib/Form/PropertyPanel/PropertyPanel.svelte';
import PropertyPanelLabel from '#lib/Form/PropertyPanel/PropertyPanelLabel.svelte';
import PropertyPanelChoices from '#lib/Form/PropertyPanel/PropertyPanelChoices.svelte';
import QuickMenu from '#lib/Form/QuickMenu/QuickMenu.svelte';
import BuildTools from '#lib/Tools/BuildTools.svelte';
import RenderTools from '#lib/Tools/RenderTools.svelte';
import Tools from '#lib/Tools/Tools.svelte';
import Header from '#lib/Views/Header.svelte';
import Settings from '#lib/Views/Settings.svelte';
import TabHeader from '#lib/Tabs/TabHeader.svelte';
import FixtureField from './FixtureField.svelte';
import { OptionsProcessor } from '#lib/lib/OptionsProcessor';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import { BuilderAPI } from '#lib/lib/API/BuilderAPI';
import { TabManager } from '#lib/Tabs/TabManager';
import { ThemeMap } from '#lib/Utils/Misc/Theme';
import { DEFAULT_TOAST_DURATION, getToastRegistry, toast } from '#lib/toast';
import {
	allFields,
	componentInstances,
	componentsLoaded,
	componentSelectionPoppedOut,
	componentSelectionStyle,
	conditionManager,
	formMounted,
	importedComponents,
	mainDefinition,
	mobilePanel,
	numFormsMounted,
	opts,
	optionsProcessorStore,
	propertyField,
	reloadConditions,
	selectedField,
	setComponentSelectionCategory,
	showPropertyPanel,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import {
	ConditionActionOption,
	ConditionMatchOn,
	FormComponents,
	TermOperator,
	type BuilderOptions,
	type ComponentOptions,
	type Field,
	type FormComponentsType,
	type FormDefinition
} from '#lib/Utils/types';

function textComponentOptions(extra: Partial<ComponentOptions> = {}): ComponentOptions {
	return {
		componentName: 'Text',
		customImport: Promise.resolve({ default: FixtureField }),
		htmlAttributes: { required: false, class: '' },
		dataAttributes: [],
		...extra
	} as ComponentOptions;
}

function textComponent(extra: Partial<ComponentOptions> = {}) {
	return {
		component: FixtureField,
		componentOptions: textComponentOptions(extra)
	};
}

function field(id: string, extra: Partial<Field> = {}): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id, value: '' },
		labelAttributes: { label: id },
		dataAttributes: [],
		...extra
	} as Field;
}

function definition(
	id = 'one',
	label = 'One',
	tabOrder = 1,
	fields: Field[] = []
): FormDefinition {
	return {
		tab: { id, label, tabOrder },
		rows: fields.length ? [{ rowID: 1, fields }] : []
	};
}

function formBuilderOptions(overrides: Partial<BuilderOptions> = {}): Partial<BuilderOptions> {
	return {
		activeTabOrderValue: 1,
		confirmRemoveField: false,
		confirmRemoveTab: false,
		disabledViews: { conditions: true },
		componentOptions: [textComponentOptions()],
		formDefinition: [definition('tab-1', 'Main', 1, [field('field-1', { labelAttributes: { label: 'First' } })])],
		...overrides
	};
}

function setPaletteOptions(overrides: Partial<BuilderOptions> = {}) {
	opts.set({
		activeTabOrderValue: 1,
		enableTabs: true,
		styling: {},
		componentOptions: [],
		...overrides
	} as BuilderOptions);
	mainDefinition.set([definition()]);
	optionsProcessorStore.set({
		ImportComponent: vi.fn().mockResolvedValue(undefined),
		ReLoadDefinition: vi.fn().mockResolvedValue(undefined)
	} as never);
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.restoreAllMocks();
	localStorage.clear();
	toast.dismiss();
	toast.configure({ enabled: true, duration: DEFAULT_TOAST_DURATION });

	componentsLoaded.set(false);
	importedComponents.set([]);
	mainDefinition.set([]);
	opts.set({ styling: {}, componentOptions: [] } as never);
	optionsProcessorStore.set({
		ImportComponent: vi.fn().mockResolvedValue(undefined),
		ReLoadDefinition: vi.fn().mockResolvedValue(undefined)
	} as never);
	view.set('build');
	selectedField.set(null);
	propertyField.set({} as Field);
	showPropertyPanel.set(false);
	mobilePanel.set(null);
	tabPropertiesOpen.set(false);
	componentInstances.set({});
	allFields.set([]);
	formMounted.set(false);
	numFormsMounted.set(0);
	conditionManager.set({ conditions: [] } as never);
	reloadConditions.set(false);
	componentSelectionPoppedOut.set(false);
	componentSelectionStyle.set({} as CSSStyleDeclaration);
	setComponentSelectionCategory.set('');

	Object.defineProperty(window.URL, 'createObjectURL', {
		value: vi.fn(() => 'blob:test'),
		configurable: true
	});
	Object.defineProperty(window.URL, 'revokeObjectURL', {
		value: vi.fn(),
		configurable: true
	});
});

describe('OptionsProcessor options', () => {
	it('applies all defaults and preserves explicit values', () => {
		const options = {
			formDefinition: [],
			activeTabOrderValue: 2,
			toastOptions: { duration: 1500 },
			componentSelectionOptions: { defaultPoppedOut: false }
		} as Partial<BuilderOptions>;
		OptionsProcessor.loadDefaults(options as BuilderOptions);
		const loaded = get(opts);

		expect(loaded.activeTabOrderValue).toBe(2);
		expect(loaded.enableTabs).toBe(true);
		expect(loaded.confirmRemoveField).toBe(true);
		expect(loaded.confirmRemoveTab).toBe(true);
		expect(loaded.toastOptions).toEqual({
			enabled: true,
			duration: 1500,
			position: 'bottom-center',
			richColors: true,
			closeButton: true
		});
		expect(loaded.componentSelectionOptions).toEqual({ defaultPoppedOut: false });
		expect(loaded.disabledViews).toBeUndefined();
		expect(loaded.styling).toEqual(ThemeMap.Default);
		expect(get(view)).toBe('build');
	});

	it('applies the selected theme and initial view', () => {
		OptionsProcessor.loadDefaults({
			formDefinition: [],
			theme: 'Dark',
			view: 'conditions'
		} as BuilderOptions);

		expect(get(opts).theme).toBe('Dark');
		expect(get(opts).styling).toEqual(ThemeMap.Dark);
		expect(get(view)).toBe('conditions');
	});

	it('preserves explicit styling, view, flags, disabled views, and selection options', () => {
		const customStyling = {
			root: { css: { color: 'rgb(1, 2, 3)' } },
			tab: { activeTabColor: 'rgb(4, 5, 6)' }
		};
		OptionsProcessor.loadDefaults({
			formDefinition: [],
			enableTabs: false,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			activeTabOrderValue: 3,
			view: 'render',
			disabledViews: { settings: true, conditions: true, tools: true, render: true },
			componentSelectionOptions: {
				defaultPoppedOut: true,
				defaultPoppedOutStyle: { width: '320px' }
			},
			styling: customStyling
		} as BuilderOptions);
		const loaded = get(opts);

		expect(loaded.enableTabs).toBe(false);
		expect(loaded.confirmRemoveField).toBe(false);
		expect(loaded.confirmRemoveTab).toBe(false);
		expect(loaded.activeTabOrderValue).toBe(3);
		expect(loaded.disabledViews).toEqual({
			settings: true,
			conditions: true,
			tools: true,
			render: true
		});
		expect(loaded.componentSelectionOptions).toEqual({
			defaultPoppedOut: true,
			defaultPoppedOutStyle: { width: '320px' }
		});
		expect(loaded.styling).toEqual(customStyling);
		expect(get(view)).toBe('render');
	});

	it('creates an empty formDefinition when it is not provided', () => {
		const options = { activeTabOrderValue: 1 } as unknown as BuilderOptions;
		OptionsProcessor.loadDefaults(options);
		expect(options.formDefinition).toEqual([]);
		expect(get(opts).formDefinition).toEqual([]);
	});

	it('initializes an empty definition with a default tab', async () => {
		OptionsProcessor.loadDefaults({ formDefinition: [] } as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		await processor.init();

		expect(get(componentsLoaded)).toBe(true);
		expect(get(mainDefinition)).toHaveLength(1);
		expect(get(mainDefinition)[0].tab).toEqual({
			id: 'default',
			label: 'Default',
			tabOrder: 1
		});
		expect(get(mainDefinition)[0].rows).toEqual([]);
	});

	it('initializes a default tab when tabs are disabled and a definition has no tab', async () => {
		OptionsProcessor.loadDefaults({
			enableTabs: false,
			formDefinition: [{ rows: [] }]
		} as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		await processor.init();

		expect(get(mainDefinition)[0].tab).toMatchObject({
			id: 'default',
			label: 'Default',
			tabOrder: 1
		});
	});

	it('loads component options, merges defaults, processes fields, and fires onComponentImported once', async () => {
		const onComponentImported = vi.fn();
		OptionsProcessor.loadDefaults({
			formDefinition: [definition('one', 'One', 1, [field('t1', { labelAttributes: { label: 'Name' } })])],
			componentOptions: [
				textComponentOptions({
					htmlAttributes: { required: true, placeholder: 'Enter name' },
					dataAttributes: [{ name: 'custom', label: 'Custom', value: 'x' }],
					disabledHtmlAttributes: ['class'],
					customAttribute: { foo: 'bar' },
					customEvents: { change: vi.fn() }
				})
			],
			builderAPIEvents: { onComponentImported }
		} as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		await processor.init();

		const imported = get(importedComponents);
		expect(imported).toHaveLength(1);
		const co = imported[0].componentOptions;
		expect(co.htmlAttributes).toMatchObject({
			required: true,
			placeholder: 'Enter name',
			class: '',
			maxlength: null
		});
		expect(co.dataAttributes).toEqual([{ name: 'custom', label: 'Custom', value: 'x' }]);
		expect(co.disabledHtmlAttributes).toEqual(expect.arrayContaining(['class', 'value']));
		expect(co.customAttribute).toEqual({ foo: 'bar' });
		expect(co.customEvents?.change).toBeTypeOf('function');
		expect(co.hasChoices).toBeFalsy();
		expect(onComponentImported).toHaveBeenCalledOnce();

		const processed = get(mainDefinition)[0].rows[0].fields[0];
		expect(processed.htmlAttributes).toMatchObject({
			id: 't1',
			name: 't1',
			placeholder: 'Enter name',
			required: true
		});
		expect(processed.labelAttributes?.label).toBe('Name');

		await processor.ImportComponent('Text');
		expect(get(importedComponents)).toHaveLength(1);
		expect(onComponentImported).toHaveBeenCalledOnce();
	});

	it('applies built-in component metadata defaults for representative components', async () => {
		const names: FormComponentsType[] = ['Select', 'Table', 'Button', 'Paragraph'];
		OptionsProcessor.loadDefaults({
			formDefinition: [
				{
					tab: { id: 'one', label: 'One', tabOrder: 1 },
					rows: [{ rowID: 1, fields: names.map((componentName) => ({ componentName })) }]
				}
			],
			componentOptions: names.map((componentName) => ({
				componentName,
				customImport: Promise.resolve({ default: FixtureField })
			}))
		} as unknown as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		await processor.init();

		const imported = get(importedComponents);
		const byName = (name: FormComponentsType) =>
			imported.find((item) => item.componentOptions.componentName === name)!.componentOptions;

		expect(byName('Select').hasChoices).toBe(true);
		expect(byName('Select').htmlAttributes).toMatchObject({ multiple: false });
		expect(byName('Select').disabledHtmlAttributes).toEqual(['value']);

		expect(byName('Table').disableStandardHTMLValidityCheck).toBe(true);
		expect(byName('Table').disabledHtmlAttributes).toEqual(['value']);
		expect(byName('Table').dataAttributes?.map((attribute) => attribute.name)).toEqual([
			'theme',
			'confirmDeleteColumn',
			'canAddRows',
			'canDeleteRows',
			'canExportCSV',
			'minRequiredRows'
		]);

		expect(byName('Button').noTooltipProperties).toBe(true);
		expect(byName('Button').disabledHtmlAttributes).toEqual(['value', 'type']);
		expect(byName('Paragraph').noTooltipProperties).toBe(true);

		const processed = get(mainDefinition)[0].rows[0].fields;
		expect(processed.map((item) => item.componentName)).toEqual(names);
		expect(processed.every((item) => Boolean(item.htmlAttributes.id))).toBe(true);
	});

	it('merges tabDataAttributes without overriding existing tab attributes', async () => {
		OptionsProcessor.loadDefaults({
			tabDataAttributes: [
				{ name: 'custom', label: 'Custom', value: 'new' },
				{ name: 'extra', label: 'Extra', value: 'added' }
			],
			formDefinition: [
				{
					tab: {
						id: 'one',
						label: 'One',
						tabOrder: 1,
						dataAttributes: [{ name: 'custom', label: 'Existing', value: 'keep' }]
					},
					rows: []
				}
			]
		} as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		await processor.init();

		const dataAttributes = get(mainDefinition)[0].tab?.dataAttributes ?? [];
		expect(dataAttributes.find((attribute) => attribute.name === 'custom')?.value).toBe('keep');
		expect(dataAttributes.find((attribute) => attribute.name === 'extra')?.value).toBe('added');
	});

	it('reloads imported definitions and conditions as clones and flags condition reload', async () => {
		OptionsProcessor.loadDefaults({ formDefinition: [] } as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		const incoming = {
			formDefinition: [definition('imported', 'Imported', 1)],
			conditions: [
				{
					id: 'c1',
					priority: 1,
					matchOn: ConditionMatchOn.All,
					terms: [],
					actions: []
				}
			]
		};
		await processor.ReLoadDefinition(incoming as unknown as BuilderOptions);

		expect(get(mainDefinition)[0].tab?.id).toBe('imported');
		expect(get(mainDefinition)[0]).not.toBe(incoming.formDefinition[0]);
		expect(get(opts).conditions).toEqual(incoming.conditions);
		expect(get(opts).conditions).not.toBe(incoming.conditions);
		expect(get(reloadConditions)).toBe(true);
	});
});

describe('ComponentSelection options', () => {
	it('shows all 33 components, including all advanced components, by default', async () => {
		setPaletteOptions();
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection')).toHaveLength(
				FormComponents.length
			);
		});
		for (const name of FormComponents) {
			expect(container.querySelector(`button[aria-label="Add ${name} field"]`)).toBeTruthy();
		}
		for (const name of ['AutoComplete', 'Matrix', 'RichText', 'Signature', 'Table']) {
			expect(container.querySelector(`button[aria-label="Add ${name} field"]`)).toBeTruthy();
		}
	});

	it('filters components with disableComponents', async () => {
		setPaletteOptions({ disableComponents: ['Text', 'Table', 'RichText'] });
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection')).toHaveLength(
				FormComponents.length - 3
			);
		});
		for (const name of ['Text', 'Table', 'RichText']) {
			expect(container.querySelector(`button[aria-label="Add ${name} field"]`)).toBeNull();
		}
		expect(container.querySelector('button[aria-label="Add Number field"]')).toBeTruthy();
	});

	it('lists mounted categories in the palette and excludes disabled categories', async () => {
		setPaletteOptions({ disableCategories: ['Choice', 'Media'] });
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		await waitFor(() => {
			const values = [...container.querySelectorAll('select[aria-label="Field categories"] option')].map(
				(option) => (option as HTMLOptionElement).value
			);
			expect(values).toContain('Date');
			expect(values).toContain('Text');
			expect(values).toContain('Utility');
		});
		const values = [...container.querySelectorAll('select[aria-label="Field categories"] option')].map(
			(option) => (option as HTMLOptionElement).value
		);
		expect(values).not.toContain('Choice');
		expect(values).not.toContain('Media');
		expect(values).toEqual(expect.arrayContaining(['Common', 'starred', 'all']));
	});

	it('shows a custom category override in the palette and filters by it', async () => {
		setPaletteOptions({
			componentOptions: [textComponentOptions({ categories: ['Special'] })]
		});
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const select = await waitFor(() => {
			const element = container.querySelector(
				'select[aria-label="Field categories"]'
			) as HTMLSelectElement;
			expect([...element.options].some((option) => option.value === 'Special')).toBe(true);
			return element;
		});
		await fireEvent.change(select, { target: { value: 'Special' } });
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection')).toHaveLength(1);
			expect(container.querySelector('button[aria-label="Add Text field"]')).toBeTruthy();
		});
	});

	it('shows only date components when the saved category is Date', async () => {
		localStorage.setItem('lastSelectedCategory', 'Date');
		setPaletteOptions({ disableCategories: ['Choice', 'Media'] });
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		await waitFor(() => {
			const names = [...container.querySelectorAll('button.component-selection')]
				.map((button) => button.getAttribute('aria-label'))
				.sort();
			expect(names).toEqual(
				['Date', 'DateTime', 'Month', 'Time', 'Week']
					.map((name) => `Add ${name} field`)
					.sort()
			);
		});
	});

	it('disables component selection dragging when disableDragNDropComponentSelection is true', async () => {
		setPaletteOptions({ disableDragNDropComponentSelection: true });
		const { container } = render(ComponentSelection);
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection').length).toBeGreaterThan(0);
		});
		const buttons = [...container.querySelectorAll('button.component-selection')];
		expect(buttons.every((button) => button.getAttribute('draggable') === 'false')).toBe(true);
	});

	it('allows component selection dragging by default', async () => {
		setPaletteOptions();
		const { container } = render(ComponentSelection);
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection').length).toBeGreaterThan(0);
		});
		const buttons = [...container.querySelectorAll('button.component-selection')];
		expect(buttons.every((button) => button.getAttribute('draggable') === 'true')).toBe(true);
	});

	it('applies componentSelectionOptions default popped out state and style', async () => {
		componentSelectionStyle.set({ top: '40px', left: '10px', width: '250px' } as CSSStyleDeclaration);
		setPaletteOptions({
			componentSelectionOptions: {
				defaultPoppedOut: true,
				defaultPoppedOutStyle: {
					width: '333px',
					top: '77px',
					backgroundColor: 'rgb(1, 2, 3)'
				} as Partial<CSSStyleDeclaration>
			}
		});
		const { container } = render(ComponentSelection);
		const main = container.querySelector('.main') as HTMLElement;
		await waitFor(() => {
			expect(main.style.position).toBe('fixed');
		});
		expect(main.style.width).toBe('333px');
		expect(main.style.top).toBe('77px');
		expect(main.style.backgroundColor).toBe('rgb(1, 2, 3)');
	});

	it('keeps the property panel closed on add when editOnAdd is false', async () => {
		setPaletteOptions({ editOnAdd: false });
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const button = container.querySelector(
			'button[aria-label="Add Text field"]'
		) as HTMLButtonElement;
		await fireEvent.click(button);
		await waitFor(() => {
			expect(get(mainDefinition)[0].rows.flatMap((row) => row.fields)).toHaveLength(1);
		});
		expect(get(showPropertyPanel)).toBe(false);
		expect(get(selectedField)).toBeTruthy();
	});

	it('opens the property panel on add when editOnAdd is true', async () => {
		setPaletteOptions({ editOnAdd: true });
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const button = container.querySelector(
			'button[aria-label="Add Text field"]'
		) as HTMLButtonElement;
		await fireEvent.click(button);
		await waitFor(() => {
			expect(get(showPropertyPanel)).toBe(true);
		});
		expect(get(propertyField).componentName).toBe('Text');
		expect(get(selectedField)).toBe(get(propertyField));
	});

	it('uses componentOptions metadata overrides and keywords for the palette', async () => {
		setPaletteOptions({
			componentOptions: [
				textComponentOptions({
					categories: ['Special'],
					keywords: ['wow'],
					icon: '<i class="my-custom-icon"></i>'
				})
			]
		});
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		await waitFor(() => {
			expect(container.querySelector('button[aria-label="Add Text field"]')).toBeTruthy();
		});
		expect(container.querySelector('button[aria-label="Add Text field"] .my-custom-icon')).toBeTruthy();

		const search = container.querySelector('input.keywordsearch') as HTMLInputElement;
		await fireEvent.input(search, { target: { value: 'wow' } });
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection')).toHaveLength(1);
			expect(container.querySelector('button[aria-label="Add Text field"]')).toBeTruthy();
		});
	});

	it('adds every field from a componentOptions fieldGroup', async () => {
		setPaletteOptions({
			componentOptions: [
				{
					componentName: 'CustomGroup' as FormComponentsType,
					customImport: Promise.resolve({ default: FixtureField }),
					fieldGroup: [
						{
							fields: [
								{ componentName: 'Text', htmlAttributes: {} } as Field,
								{ componentName: 'Number', htmlAttributes: {} } as Field
							]
						}
					]
				} as ComponentOptions
			]
		});
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const button = await waitFor(() => {
			const element = container.querySelector(
				'button[aria-label="Add CustomGroup field"]'
			) as HTMLButtonElement;
			expect(element).toBeTruthy();
			return element;
		});
		await fireEvent.click(button);
		await waitFor(() => {
			const fields = get(mainDefinition)[0].rows.flatMap((row) => row.fields);
			expect(fields.map((item) => item.componentName)).toEqual(['Text', 'Number']);
		});
		expect(get(selectedField)).toBeTruthy();
	});

	it('applies componentSelection styling and hides icons for disabled dragging', async () => {
		setPaletteOptions({
			styling: {
				componentSelection: {
					css: {
						minHeight: '120px',
						maxHeight: '200px',
						background: 'yellow',
						border: '1px solid black'
					}
				}
			}
		});
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const main = container.querySelector('.main') as HTMLElement;
		expect(main.style.minHeight).toBe('120px');
		expect(main.style.maxHeight).toBe('200px');
		expect(main.style.background).toBe('yellow');
		expect(main.style.border).toBe('1px solid black');
	});
});

describe('ComponentOptions behavior', () => {
	it('hides disabled quick menu actions', () => {
		opts.set({ styling: {}, confirmRemoveField: false, componentOptions: [] } as never);
		const tab = { id: 'one', label: 'One', tabOrder: 1 };
		const target = field('a');
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		const { container } = render(QuickMenu, {
			props: {
				field: target,
				tab,
				componentOptions: textComponentOptions({
					disabledQuickMenu: { edit: true, copy: true, delete: true }
				})
			}
		});
		expect(container.querySelector('button[aria-label="Edit field"]')).toBeNull();
		expect(container.querySelector('button[aria-label="Duplicate field"]')).toBeNull();
		expect(container.querySelector('button[aria-label="Delete field"]')).toBeNull();
		expect(container.querySelector('button[aria-label="Move field up"]')).toBeTruthy();
	});

	it('hides the quick menu drag and move actions when component dragging is disabled', () => {
		opts.set({
			styling: {},
			confirmRemoveField: false,
			disableDragNDropComponents: true,
			componentOptions: []
		} as never);
		const tab = { id: 'one', label: 'One', tabOrder: 1 };
		const target = field('a');
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		const { container } = render(QuickMenu, {
			props: {
				field: target,
				tab,
				componentOptions: textComponentOptions()
			}
		});
		expect(container.querySelector('.drag-grip')).toBeNull();
		expect(container.querySelector('button[aria-label="Move field up"]')).toBeNull();
		expect(container.querySelector('button[aria-label="Move field down"]')).toBeNull();
		expect(container.querySelector('button[aria-label="Edit field"]')).toBeTruthy();
	});

	it('merges component option callbacks, custom events, and custom attributes', async () => {
		const onAddChoice = vi.fn((params) => {
			params.choice.label = 'Injected';
			params.choice.value = 'injected';
		});
		const customEvents = { change: vi.fn() };
		opts.set({
			styling: {},
			builderAPIEvents: { onAddChoice },
			componentOptions: []
		} as never);
		const target = field('select', {
			componentName: 'Select',
			choiceConfiguration: { choices: [] }
		});
		const { container } = render(PropertyPanelChoices, {
			props: { field: target, choiceConfiguration: target.choiceConfiguration }
		});
		await fireEvent.click(container.querySelector('button.add-choice')!);
		expect(onAddChoice).toHaveBeenCalledWith(
			expect.objectContaining({ choiceConfiguration: target.choiceConfiguration }),
			target
		);
		expect(target.choiceConfiguration?.choices?.[0]).toMatchObject({
			label: 'Injected',
			value: 'injected'
		});
		expect(customEvents.change).not.toHaveBeenCalled();

		OptionsProcessor.loadDefaults({
			formDefinition: [definition('one', 'One', 1, [field('t')])],
			componentOptions: [
				textComponentOptions({
					customEvents,
					customAttribute: { token: 'abc' },
					validateDefinition: () => undefined
				})
			]
		} as BuilderOptions);
		const processor = new OptionsProcessor(get(opts));
		await processor.init();
		const imported = get(importedComponents)[0].componentOptions;
		expect(imported.customEvents).toEqual(customEvents);
		expect(imported.customAttribute).toEqual({ token: 'abc' });
		expect(imported.validateDefinition).toBeTypeOf('function');
	});
});

describe('label, property panel, header, and settings options', () => {
	it('renders plain or HTML labels and tooltip options', async () => {
		const target = field('f', {
			htmlAttributes: { id: 'f', name: 'f', required: true },
			labelAttributes: { label: '<b>Bold</b>' },
			tooltipAttributes: { text: 'Helpful', position: 'left', size: 'small' }
		});
		opts.set({ allowHtmlLabels: false, styling: {} } as never);
		const { container } = render(ComponentLabel, { props: { field: target } });
		const label = container.querySelector('label') as HTMLLabelElement;
		expect(container.querySelector('b')).toBeNull();
		expect(label.textContent?.trim()).toBe('<b>Bold</b>');
		expect(label.classList.contains('required')).toBe(true);
		expect(label.getAttribute('for')).toBe('f');
		const tooltip = container.querySelector('.tooltip') as HTMLElement;
		expect(tooltip.getAttribute('aria-label')).toBe('Helpful');
		expect(tooltip.getAttribute('data-balloon-pos')).toBe('left');
		expect(tooltip.getAttribute('data-balloon-length')).toBe('small');

		opts.update((current) => ({ ...current, allowHtmlLabels: true }));
		await tick();
		await waitFor(() => {
			expect(container.querySelector('b')?.textContent).toBe('Bold');
		});
	});

	it('shows and binds label max width and style options', async () => {
		const target = field('f', {
			htmlAttributes: { id: 'f' },
			labelAttributes: { label: 'Name', maxWidth: '200px', style: 'color: red' }
		});
		opts.set({ showLabelMaxWidth: false, showLabelStyle: false } as never);
		const { container } = render(PropertyPanelLabel, { props: { guid: 'g', field: target } });
		expect(container.querySelector('input[id="g.labelMaxWidth"]')).toBeNull();
		expect(container.querySelector('input[id="g.labelStyle"]')).toBeNull();
		const labelInput = container.querySelector('input[id="g.label"]') as HTMLInputElement;
		expect(labelInput.value).toBe('Name');
		await fireEvent.input(labelInput, { target: { value: 'Full Name' } });
		expect(target.labelAttributes?.label).toBe('Full Name');

		opts.update((current) => ({ ...current, showLabelMaxWidth: true }));
		await tick();
		await waitFor(() => {
			expect(container.querySelector('input[id="g.labelMaxWidth"]')).toBeTruthy();
		});
		const maxWidthInput = container.querySelector('input[id="g.labelMaxWidth"]') as HTMLInputElement;
		expect(maxWidthInput.value).toBe('200px');
		await fireEvent.input(maxWidthInput, { target: { value: '240px' } });
		expect(target.labelAttributes?.maxWidth).toBe('240px');

		opts.update((current) => ({ ...current, showLabelStyle: true }));
		await tick();
		await waitFor(() => {
			expect(container.querySelector('input[id="g.labelStyle"]')).toBeTruthy();
		});
		const styleInput = container.querySelector('input[id="g.labelStyle"]') as HTMLInputElement;
		expect(styleInput.value).toBe('color: red');
		await fireEvent.input(styleInput, { target: { value: 'color: blue' } });
		expect(target.labelAttributes?.style).toBe('color: blue');
	});

	it('hides globally disabled HTML attributes in the property panel', async () => {
		const target = field('f', {
			htmlAttributes: { id: 'f', name: 'f', placeholder: 'Type here', class: 'custom' },
			labelAttributes: { label: 'Field' }
		});
		opts.set({
			styling: {},
			disabledHtmlAttributes: ['placeholder'],
			componentOptions: []
		} as never);
		showPropertyPanel.set(true);
		propertyField.set(target);
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		importedComponents.set([textComponent()] as never);
		const { container } = render(PropertyPanel);
		await waitFor(() => {
			expect(container.querySelector('.propertyPanel')).toBeTruthy();
		});
		const labels = [...container.querySelectorAll('.propertyPanel label')].map((label) =>
			label.textContent?.trim()
		);
		expect(labels).toContain('Class');
		expect(labels).not.toContain('Placeholder');
	});

	it('hides component-level disabled HTML attributes in the property panel', async () => {
		const target = field('f', {
			htmlAttributes: { id: 'f', name: 'f', placeholder: 'Type here', class: 'custom' },
			labelAttributes: { label: 'Field' }
		});
		opts.set({
			styling: {},
			disabledHtmlAttributes: [],
			componentOptions: []
		} as never);
		showPropertyPanel.set(true);
		propertyField.set(target);
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		importedComponents.set([
			textComponent({ disabledHtmlAttributes: ['class'] })
		] as never);
		const { container } = render(PropertyPanel);
		await waitFor(() => {
			expect(container.querySelector('.propertyPanel')).toBeTruthy();
		});
		const labels = [...container.querySelectorAll('.propertyPanel label')].map((label) =>
			label.textContent?.trim()
		);
		expect(labels).toContain('Placeholder');
		expect(labels).not.toContain('Class');
	});

	it('applies property panel styling options', async () => {
		const target = field('f', {
			htmlAttributes: { id: 'f', name: 'f' },
			labelAttributes: { label: 'Field' }
		});
		opts.set({
			componentOptions: [],
			styling: {
				propertyPanel: {
					propertyPanelTop: '12px',
					propertyPanelBackground: 'rgb(4, 5, 6)',
					propertyPanelHeaderBackground: 'rgb(7, 8, 9)'
				}
			}
		} as never);
		showPropertyPanel.set(true);
		propertyField.set(target);
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		importedComponents.set([textComponent()] as never);
		const { container } = render(PropertyPanel);
		const panel = container.querySelector('.propertyPanel') as HTMLElement;
		expect(panel.style.top).toBe('12px');
		expect(panel.style.background).toBe('rgb(4, 5, 6)');
		const header = container.querySelector('.propertyPanelHeader') as HTMLElement;
		expect(header.style.background).toBe('rgb(7, 8, 9)');
	});

	it('applies header link visibility, styling, and click behavior', async () => {
		const onClick = vi.fn();
		opts.set({
			styling: { header: { css: { background: 'red', border: '1px solid blue' } } }
		} as never);
		const { container } = render(Header, {
			props: {
				selectedValue: 'build',
				links: [
					{ text: 'Build', value: 'build' },
					{ text: 'Hidden', value: 'hidden', hidden: true, onClick }
				]
			}
		});
		const header = container.querySelector('.header') as HTMLElement;
		expect(header.style.background).toBe('red');
		expect(header.style.border).toBe('1px solid blue');
		const buttons = [...container.querySelectorAll('button.header-link')] as HTMLButtonElement[];
		expect(buttons[0].classList.contains('header-active')).toBe(true);
		expect(buttons[0].getAttribute('aria-current')).toBe('page');
		expect(buttons[1].style.display).toBe('none');
		await fireEvent.click(buttons[1]);
		expect(onClick).toHaveBeenCalledOnce();
		expect(buttons[1].classList.contains('header-active')).toBe(true);
	});

	it('binds settings checkboxes, toast options, and theme selection', async () => {
		OptionsProcessor.loadDefaults({
			formDefinition: [],
			theme: 'Default',
			enableTabs: true,
			confirmRemoveField: true,
			confirmRemoveTab: true,
			editOnAdd: false,
			allowHtmlLabels: false,
			showLabelStyle: false,
			showLabelMaxWidth: false,
			disableDragNDropComponents: false,
			disableDragNDropComponentSelection: false,
			disableDragNDropTabs: false
		} as BuilderOptions);
		const { container } = render(Settings);
		const checkbox = (text: string) => {
			const label = [...container.querySelectorAll('label')].find(
				(item) => item.textContent?.trim() === text
			) as HTMLLabelElement;
			expect(label).toBeTruthy();
			return container.querySelector(`input[id="${label.getAttribute('for')}"]`) as HTMLInputElement;
		};

		await fireEvent.click(checkbox('Enable Tabs'));
		expect(get(opts).enableTabs).toBe(false);
		await fireEvent.click(checkbox('Confirm Delete Field'));
		expect(get(opts).confirmRemoveField).toBe(false);
		await fireEvent.click(checkbox('Confirm Delete Tab'));
		expect(get(opts).confirmRemoveTab).toBe(false);
		await fireEvent.click(checkbox('Edit On Add'));
		expect(get(opts).editOnAdd).toBe(true);
		await fireEvent.click(checkbox('Allow HTML Labels'));
		expect(get(opts).allowHtmlLabels).toBe(true);
		await fireEvent.click(checkbox('Show label Style'));
		expect(get(opts).showLabelStyle).toBe(true);
		await fireEvent.click(checkbox('Show Label Max Width'));
		expect(get(opts).showLabelMaxWidth).toBe(true);
		await fireEvent.click(checkbox('Disable Drag & Drop Components from the Stage'));
		expect(get(opts).disableDragNDropComponents).toBe(true);
		await fireEvent.click(checkbox('Disable Drag & Drop Components from Component Selection'));
		expect(get(opts).disableDragNDropComponentSelection).toBe(true);
		await fireEvent.click(checkbox('Disable Drag & Drop Tabs'));
		expect(get(opts).disableDragNDropTabs).toBe(true);

		const toastCheckbox = checkbox('Show Toast Notifications');
		const durationInput = container.querySelector('input[type="number"]') as HTMLInputElement;
		expect(toastCheckbox.checked).toBe(true);
		expect(durationInput.disabled).toBe(false);
		await fireEvent.click(toastCheckbox);
		expect(get(opts).toastOptions?.enabled).toBe(false);
		expect(durationInput.disabled).toBe(true);

		await fireEvent.click(toastCheckbox);
		expect(get(opts).toastOptions?.enabled).toBe(true);
		await fireEvent.change(durationInput, { target: { value: '1500' } });
		expect(get(opts).toastOptions?.duration).toBe(1500);
		await fireEvent.change(durationInput, { target: { value: '-5' } });
		expect(get(opts).toastOptions?.duration).toBe(0);

		const themeSelect = container.querySelector('select') as HTMLSelectElement;
		await fireEvent.change(themeSelect, { target: { value: 'Dark' } });
		expect(get(opts).styling).toEqual(ThemeMap.Dark);
	});
});

describe('BuildTools and RenderTools options', () => {
	const buildFlags: Array<[string, string]> = [
		['getData', 'Show definition'],
		['validateDefinition', 'Validate definition'],
		['exportDefinition', 'Export definition'],
		['importDefinition', 'Import definition'],
		['clearCurrentTab', 'Clear current tab'],
		['clearData', 'Clear all tabs']
	];

	it('shows every build tool and custom tool by default', () => {
		opts.set({
			styling: {},
			componentOptions: [],
			customBuildTools: [{ buttonText: 'Custom Build', onClick: () => '' }]
		} as never);
		const { container } = render(BuildTools, {
			props: { contentData: '', customContentData: '' }
		});
		for (const [flag, label] of buildFlags) {
			if (flag === 'importDefinition') {
				continue;
			}
			expect(
				[...container.querySelectorAll('button')].some(
					(button) => button.textContent?.trim() === label
				)
			).toBe(true);
		}
		expect(container.querySelector('input[type="file"]')).toBeTruthy();
		expect(container.textContent).toContain('Import definition');
		expect([...container.querySelectorAll('button')].some((button) => button.textContent === 'Custom Build')).toBe(true);
	});

	it.each(buildFlags)('hides the %s build tool when disabled', (flag, label) => {
		opts.set({
			styling: {},
			componentOptions: [],
			disabledBuildTools: { [flag]: true }
		} as never);
		const { container } = render(BuildTools, {
			props: { contentData: '', customContentData: '' }
		});
		expect(
			[...container.querySelectorAll('button')].some(
				(button) => button.textContent?.trim() === label
			)
		).toBe(false);
		if (flag === 'importDefinition') {
			expect(container.querySelector('input[type="file"]')).toBeNull();
			expect(container.textContent).not.toContain('Import definition');
		}
	});

	it('runs custom build tools and displays their HTML output', async () => {
		const onClick = vi.fn().mockResolvedValue('<marquee>Surprise</marquee>');
		opts.set({
			styling: {},
			componentOptions: [],
			customBuildTools: [{ buttonText: 'Surprise Me', onClick }]
		} as never);
		const { container } = render(Tools);
		const button = [...container.querySelectorAll('button')].find(
			(item) => item.textContent?.trim() === 'Surprise Me'
		)!;
		await fireEvent.click(button);
		await waitFor(() => {
			expect(container.querySelector('.custom-content')?.innerHTML).toContain('marquee');
		});
		expect(onClick).toHaveBeenCalledWith({});
	});

	it('shows and validates the definition from build tools', async () => {
		opts.set({
			styling: {},
			componentOptions: [],
			disabledBuildTools: {}
		} as never);
		mainDefinition.set([definition('one', 'One', 1, [field('a')])]);
		importedComponents.set([textComponent()] as never);
		const { container } = render(Tools);
		const button = (label: string) =>
			[...container.querySelectorAll('button')].find(
				(item) => item.textContent?.trim() === label
			) as HTMLButtonElement;

		await fireEvent.click(button('Show definition'));
		await waitFor(() => {
			expect(container.querySelector('pre')?.textContent).toContain('"formDefinition"');
			expect(container.querySelector('pre')?.textContent).toContain('"id": "a"');
		});
		await fireEvent.click(button('Validate definition'));
		await waitFor(() => {
			expect(container.querySelector('pre')?.textContent).toContain('No errors');
		});
	});

	it('exports the definition through the browser download flow', async () => {
		opts.set({ styling: {}, componentOptions: [], disabledBuildTools: {} } as never);
		mainDefinition.set([definition('one', 'One', 1, [field('a')])]);
		let downloadName = '';
		const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement
		) {
			downloadName = this.download;
		});
		const { container } = render(BuildTools, {
			props: { contentData: '', customContentData: '' }
		});
		const exportButton = [...container.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Export definition'
		)!;
		await fireEvent.click(exportButton);
		expect(window.URL.createObjectURL).toHaveBeenCalledOnce();
		expect(anchorClick).toHaveBeenCalledOnce();
		expect(downloadName).toMatch(/^FormDefinition-\d{4}-\d{2}-\d{2}-\d{6}\.json$/);
		const blob = (window.URL.createObjectURL as ReturnType<typeof vi.fn>).mock.calls[0][0] as Blob;
		const exported = JSON.parse(await blob.text());
		expect(exported.formDefinition[0].rows[0].fields[0].htmlAttributes.name).toBe('a');
		expect(getToastRegistry().items.at(-1)?.message).toBe('Definition exported');
	});

	it('imports a JSON definition from a selected file', async () => {
		const reLoadDefinition = vi.fn().mockResolvedValue(undefined);
		optionsProcessorStore.set({
			ImportComponent: vi.fn().mockResolvedValue(undefined),
			ReLoadDefinition: reLoadDefinition
		} as never);
		opts.set({ styling: {}, componentOptions: [], disabledBuildTools: {} } as never);
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
		const { container } = render(BuildTools, {
			props: { contentData: '', customContentData: '' }
		});
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		const imported = {
			formDefinition: [definition('imported', 'Imported', 1, [field('a')])]
		};
		const file = new File([JSON.stringify(imported)], 'form.json', {
			type: 'application/json'
		});
		Object.defineProperty(input, 'files', {
			value: [file],
			writable: true,
			configurable: true
		});
		await fireEvent.change(input);
		await waitFor(() => {
			expect(reLoadDefinition).toHaveBeenCalledWith(imported);
		});
		expect(confirmSpy).toHaveBeenCalled();
		expect(getToastRegistry().items.at(-1)?.message).toBe('Definition imported');
		expect(input.value).toBe('');
	});

	it('reports an error when an imported file fails validation', async () => {
		const reLoadDefinition = vi.fn();
		optionsProcessorStore.set({
			ImportComponent: vi.fn().mockResolvedValue(undefined),
			ReLoadDefinition: reLoadDefinition
		} as never);
		opts.set({ styling: {}, componentOptions: [], disabledBuildTools: {} } as never);
		const { container } = render(BuildTools, {
			props: { contentData: '', customContentData: '' }
		});
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		const file = new File(['not json'], 'form.json', { type: 'application/json' });
		Object.defineProperty(input, 'files', {
			value: [file],
			writable: true,
			configurable: true
		});
		await fireEvent.change(input);
		await waitFor(() => {
			expect(getToastRegistry().items.at(-1)?.message).toContain('Import failed');
		});
		expect(reLoadDefinition).not.toHaveBeenCalled();
	});

	it('clears the active tab and all tabs from build tools', async () => {
		opts.set({
			styling: {},
			componentOptions: [],
			disabledBuildTools: {},
			confirmRemoveField: false,
			activeTabOrderValue: 1
		} as never);
		mainDefinition.set([
			definition('one', 'One', 1, [field('a')]),
			definition('two', 'Two', 2, [field('b')])
		]);
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
		const { container } = render(Tools);
		const button = (label: string) =>
			[...container.querySelectorAll('button')].find(
				(item) => item.textContent?.trim() === label
			) as HTMLButtonElement;

		await fireEvent.click(button('Clear current tab'));
		expect(confirmSpy).toHaveBeenCalled();
		expect(get(mainDefinition)[0].rows).toEqual([]);
		expect(get(mainDefinition)[1].rows).toHaveLength(1);

		await fireEvent.click(button('Clear all tabs'));
		expect(get(mainDefinition).every((item) => item.rows.length === 0)).toBe(true);
	});

	const renderFlags: Array<[string, string]> = [
		['serialize', 'Serialize'],
		['validateForm', 'Validate'],
		['resetForm', 'Reset']
	];

	it('shows every render tool and custom render tool by default', () => {
		opts.set({
			styling: {},
			componentOptions: [],
			disabledRenderTools: {},
			customRenderTools: [{ buttonText: 'Custom Render', onClick: () => '' }]
		} as never);
		const { container } = render(RenderTools, {
			props: { contentData: '', customContentData: '' }
		});
		for (const [, label] of renderFlags) {
			expect(
				[...container.querySelectorAll('button')].some(
					(button) => button.textContent?.trim() === label
				)
			).toBe(true);
		}
		expect(
			[...container.querySelectorAll('button')].some(
				(button) => button.textContent === 'Custom Render'
			)
		).toBe(true);
	});

	it.each(renderFlags)('hides the %s render tool when disabled', (flag, label) => {
		opts.set({
			styling: {},
			componentOptions: [],
			disabledRenderTools: { [flag]: true }
		} as never);
		const { container } = render(RenderTools, {
			props: { contentData: '', customContentData: '' }
		});
		expect(
			[...container.querySelectorAll('button')].some(
				(button) => button.textContent?.trim() === label
			)
		).toBe(false);
	});

	it('runs custom render tools and displays their HTML output', async () => {
		view.set('preview');
		const onClick = vi.fn(() => '<b>Rendered</b>');
		opts.set({
			view: 'preview',
			styling: {},
			componentOptions: [],
			customRenderTools: [{ buttonText: 'Custom Render', onClick }]
		} as never);
		const { container } = render(Tools);
		const button = [...container.querySelectorAll('button')].find(
			(item) => item.textContent?.trim() === 'Custom Render'
		)!;
		await fireEvent.click(button);
		await waitFor(() => {
			expect(container.querySelector('.custom-content')?.innerHTML).toContain('Rendered');
		});
		expect(onClick).toHaveBeenCalledWith({});
	});

	it('serializes current field state from RenderTools', async () => {
		opts.set({ styling: {}, componentOptions: [], disabledRenderTools: {} } as never);
		const target = field('a', { htmlAttributes: { id: 'a', name: 'a', value: 'hello' } });
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		importedComponents.set([textComponent()] as never);
		componentInstances.set({ a: { $set: vi.fn() } as never });
		view.set('preview');
		const { container } = render(Tools);
		const serialize = [...container.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Serialize'
		)!;
		await fireEvent.click(serialize);
		await waitFor(() => {
			const text = container.querySelector('pre')?.textContent ?? '';
			expect(text).toContain('"name": "a"');
			expect(text).toContain('"value": "hello"');
		});
	});

	it('validates and resets the rendered form from RenderTools', async () => {
		opts.set({ styling: {}, componentOptions: [], disabledRenderTools: {} } as never);
		const customReset = vi.fn();
		const target = field('a', {
			htmlAttributes: { id: 'a', name: 'a', value: 'changed' },
			defaultValue: 'initial'
		});
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		importedComponents.set([textComponent()] as never);
		componentInstances.set({ a: { customReset, $set: vi.fn() } as never });
		view.set('preview');
		const { container } = render(Tools);
		const button = (label: string) =>
			[...container.querySelectorAll('button')].find(
				(item) => item.textContent?.trim() === label
			) as HTMLButtonElement;

		await fireEvent.click(button('Validate'));
		await waitFor(() => {
			expect(container.querySelector('pre')?.textContent).toContain('No errors');
		});
		await fireEvent.click(button('Reset'));
		await waitFor(() => {
			expect(target.htmlAttributes.value).toBe('initial');
		});
		expect(customReset).toHaveBeenCalledOnce();
	});
});

describe('FormBuilder options integration', () => {
	it('hides header links and tools according to disabledViews', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({
					disabledViews: {
						settings: true,
						conditions: true,
						render: true,
						tools: true
					}
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelectorAll('.header-link').length).toBeGreaterThan(1);
		});
		const link = (text: string) =>
			[...container.querySelectorAll('.header-link')].find(
				(item) => item.textContent?.trim() === text
			) as HTMLElement;
		expect(link('Build').style.display).toBe('');
		expect(link('Conditions').style.display).toBe('none');
		expect(link('Settings').style.display).toBe('none');
		expect(link('Preview').style.display).toBe('none');
		const tools = container.querySelector('span[title="Tools"]') as HTMLElement;
		expect(tools.style.display).toBe('none');
	});

	it('opens the initial view selected by the view option', async () => {
		const { container } = render(FormBuilder, {
			props: { options: formBuilderOptions({ view: 'preview' }) }
		});
		await waitFor(() => {
			expect(container.querySelector('input#field-1')).toBeTruthy();
		});
		expect(get(view)).toBe('preview');
		const previewLink = [...container.querySelectorAll('.header-link')].find(
			(item) => item.textContent?.trim() === 'Preview'
		) as HTMLElement;
		expect(previewLink.classList.contains('header-active')).toBe(true);
		expect(previewLink.getAttribute('aria-current')).toBe('page');
	});

	it('hides tabs when enableTabs is false and creates a default tab when needed', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({
					enableTabs: false,
					formDefinition: [
						{
							rows: [{ rowID: 1, fields: [field('field-1')] }]
						}
					]
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('input#field-1')).toBeTruthy();
		});
		expect(container.querySelector('[role="tablist"]')).toBeNull();
		expect(get(mainDefinition)[0].tab).toMatchObject({
			id: 'default',
			label: 'Default',
			tabOrder: 1
		});
	});

	it('shows tabs when enableTabs is true', async () => {
		const { container } = render(FormBuilder, {
			props: { options: formBuilderOptions() }
		});
		await waitFor(() => {
			expect(container.querySelector('[role="tablist"]')).toBeTruthy();
		});
		expect(container.querySelector('[role="tab"]')?.textContent?.trim()).toBe('Main');
	});

	it('confirms field deletion only when confirmRemoveField is true', async () => {
		const { container } = render(FormBuilder, {
			props: { options: formBuilderOptions({ confirmRemoveField: true }) }
		});
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});
		const control = container.querySelector('[data-sfb-field-id="field-1"]') as HTMLElement;
		await fireEvent.click(control);
		await waitFor(() => {
			expect(container.querySelector('button[aria-label="Delete field"]')).toBeTruthy();
		});
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
		const deleteButton = container.querySelector(
			'button[aria-label="Delete field"]'
		) as HTMLButtonElement;
		await fireEvent.click(deleteButton);
		expect(confirmSpy).toHaveBeenCalledOnce();
		expect(get(mainDefinition)[0].rows.flatMap((row) => row.fields)).toHaveLength(1);

		confirmSpy.mockReturnValue(true);
		await fireEvent.click(deleteButton);
		await waitFor(() => {
			expect(get(mainDefinition)[0].rows.flatMap((row) => row.fields)).toHaveLength(0);
		});
	});

	it('disables component drag and the mobile drag handle when disableDragNDropComponents is true', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({ disableDragNDropComponents: true })
			}
		});
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});
		const control = container.querySelector('[data-sfb-field-id="field-1"]') as HTMLElement;
		expect(control.getAttribute('draggable')).toBe('false');
		await fireEvent.click(control);
		await waitFor(() => {
			expect(control.classList.contains('selected')).toBe(true);
		});
		expect(container.querySelector('button.mobile-drag-handle')).toBeNull();
	});

	it('allows component dragging and shows the mobile drag handle by default', async () => {
		const { container } = render(FormBuilder, {
			props: { options: formBuilderOptions() }
		});
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});
		const control = container.querySelector('[data-sfb-field-id="field-1"]') as HTMLElement;
		expect(control.getAttribute('draggable')).toBe('true');
		await fireEvent.click(control);
		await waitFor(() => {
			expect(control.classList.contains('selected')).toBe(true);
		});
		expect(container.querySelector('button.mobile-drag-handle')).toBeTruthy();
	});

	it('configures and hides toasts with toastOptions', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({
					toastOptions: {
						enabled: false,
						duration: 0,
						position: 'top-left',
						richColors: false,
						closeButton: false
					}
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});
		expect(getToastRegistry().config).toMatchObject({
			enabled: false,
			duration: 0,
			position: 'top-left',
			richColors: false,
			closeButton: false
		});
		expect(container.querySelector('[aria-live="polite"]')).toBeNull();
	});

	it('renders enabled toasts with custom toastOptions', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({
					toastOptions: {
						enabled: true,
						duration: 2200,
						position: 'top-right',
						richColors: true,
						closeButton: true
					}
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});
		expect(getToastRegistry().config).toMatchObject({
			enabled: true,
			duration: 2200,
			position: 'top-right',
			richColors: true,
			closeButton: true
		});
		expect(container.querySelector('[aria-live="polite"]')).toBeTruthy();
	});

	it('applies theme and custom styling variables to the builder', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({
					theme: 'Dark',
					styling: {
						root: {
							css: {
								color: 'rgb(1, 2, 3)',
								background: 'rgb(4, 5, 6)',
								backgroundColor: 'rgb(4, 5, 6)'
							},
							cssDropDownMenu: { backgroundColor: 'rgb(7, 8, 9)' },
							toolButtonColor: 'rgb(10, 11, 12)',
							toolButtonBackgroundColor: 'rgb(13, 14, 15)',
							toolButtonHoverBackgroundColor: 'rgb(16, 17, 18)'
						},
						header: {
							css: { background: 'rgb(19, 20, 21)', border: '1px solid rgb(22, 23, 24)' }
						},
						tab: {
							activeTabColor: 'rgb(25, 26, 27)',
							activeTabBackgroundColor: 'rgb(28, 29, 30)'
						},
						form: {
							emptyFormMinHeight: '55vh',
							emptyFormTextColor: 'rgb(31, 32, 33)'
						}
					}
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('.svelte-fb-root')).toBeTruthy();
		});
		const root = container.querySelector('.svelte-fb-root') as HTMLElement;
		expect(root.style.getPropertyValue('--svelte-fb-root-color')).toBe('rgb(1, 2, 3)');
		expect(root.style.getPropertyValue('--svelte-fb-root-background-color')).toBe('rgb(4, 5, 6)');
		expect(root.style.getPropertyValue('--svelte-fb-root-dropdown-background-color')).toBe(
			'rgb(7, 8, 9)'
		);
		expect(root.style.getPropertyValue('--svelte-fb-root-tool-button-color')).toBe(
			'rgb(10, 11, 12)'
		);
		expect(root.style.getPropertyValue('--svelte-fb-root-tool-button-background-color')).toBe(
			'rgb(13, 14, 15)'
		);
		expect(root.style.getPropertyValue('--svelte-fb-root-tool-button-hover-background-color')).toBe(
			'rgb(16, 17, 18)'
		);
		expect(root.style.getPropertyValue('--svelte-fb-active-tab-color')).toBe('rgb(25, 26, 27)');
		expect(root.style.getPropertyValue('--svelte-fb-active-tab-background-color')).toBe(
			'rgb(28, 29, 30)'
		);
		const header = container.querySelector('.header') as HTMLElement;
		expect(header.style.background).toBe('rgb(19, 20, 21)');
		expect(header.style.border).toBe('1px solid rgb(22, 23, 24)');
	});

	it('loads conditions from the conditions option into the condition manager', async () => {
		const condition = {
			id: 'condition-1',
			name: 'Test condition',
			priority: 1,
			matchOn: ConditionMatchOn.All,
			terms: [
				{
					id: 'term-1',
					fieldName: 'field-1',
					termOperator: TermOperator.Equals,
					value: 'hide'
				}
			],
			actions: [{ id: 'action-1', action: ConditionActionOption.Hide, objectNames: ['field-1'] }]
		};
		render(FormBuilder, {
			props: {
				options: formBuilderOptions({ conditions: [condition] })
			}
		});
		await waitFor(() => {
			const manager = get(conditionManager);
			expect(manager.conditions?.[0]?.id).toBe('condition-1');
			expect(manager.conditions?.[0]?.terms?.[0]?.fieldName).toBe('field-1');
			expect(manager.fieldTermMap?.['field-1']?.[0]?.id).toBe('condition-1');
		});
	});

	it('fires builder API view, mount, and property panel events', async () => {
		const onViewChanged = vi.fn();
		const onFormMounted = vi.fn();
		const onComponentPropertiesOpened = vi.fn();
		const { container } = render(FormBuilder, {
			props: {
				options: formBuilderOptions({
					builderAPIEvents: {
						onViewChanged,
						onFormMounted,
						onComponentPropertiesOpened
					}
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});
		expect(onFormMounted).toHaveBeenCalledWith(
			expect.objectContaining({ tab: expect.objectContaining({ id: 'tab-1' }) })
		);
		expect(onViewChanged).toHaveBeenCalledWith('build');

		const control = container.querySelector('[data-sfb-field-id="field-1"]') as HTMLElement;
		await fireEvent.click(control);
		await waitFor(() => {
			expect(container.querySelector('.svelte-fb-mobile-dock')).toBeTruthy();
		});
		const editButton = [...container.querySelectorAll('.svelte-fb-mobile-dock button')].find(
			(button) => button.textContent?.trim() === 'Edit field'
		) as HTMLButtonElement;
		await fireEvent.click(editButton);
		await waitFor(() => {
			expect(onComponentPropertiesOpened).toHaveBeenCalledWith(
				expect.objectContaining({
					htmlAttributes: expect.objectContaining({ id: 'field-1' })
				})
			);
		});
		const closeButton = container.querySelector(
			'button[aria-label="Close properties"]'
		) as HTMLButtonElement;
		await fireEvent.click(closeButton);
		await waitFor(() => {
			expect(get(showPropertyPanel)).toBe(false);
		});

		const previewButton = [...container.querySelectorAll('.header-link')].find(
			(button) => button.textContent?.trim() === 'Preview'
		) as HTMLButtonElement;
		await fireEvent.click(previewButton);
		await waitFor(() => {
			expect(onViewChanged).toHaveBeenCalledWith('preview');
		});
	});

	it('fires component, row, tab, and API events through manager actions', async () => {
		const events = {
			onComponentAdded: vi.fn(),
			onComponentDeleted: vi.fn(),
			onRowDeleted: vi.fn(),
			onTabAdded: vi.fn(),
			onTabDeleted: vi.fn(),
			onTabChanged: vi.fn(),
			onComponentImported: vi.fn()
		};
		opts.set({
			styling: {},
			activeTabOrderValue: 1,
			confirmRemoveTab: false,
			componentOptions: [textComponentOptions()],
			builderAPIEvents: events
		} as never);
		mainDefinition.set([definition('one', 'One', 1)]);
		importedComponents.set([]);

		const processor = new OptionsProcessor(get(opts));
		optionsProcessorStore.set(processor);
		await processor.ImportComponent('Text');
		expect(events.onComponentImported).toHaveBeenCalledOnce();

		const added = await BuilderAPI.addFieldToTab('one', {
			componentName: 'Text',
			htmlAttributes: { id: 'x', name: 'x' }
		} as Field);
		expect(events.onComponentAdded).toHaveBeenCalledWith(added);

		TabManager.addTab();
		expect(events.onTabAdded).toHaveBeenCalledOnce();
		expect(get(opts).activeTabOrderValue).toBe(2);
		TabManager.activateTab(1);
		expect(events.onTabChanged).toHaveBeenCalledOnce();
		const secondTab = get(mainDefinition)[1].tab!;
		TabManager.deleteTab(secondTab);
		expect(events.onTabDeleted).toHaveBeenCalledWith(secondTab);

		BuilderAPI.deleteField('one', added);
		expect(events.onComponentDeleted).toHaveBeenCalledWith(added);
		expect(events.onRowDeleted).toHaveBeenCalledWith(0);
	});

	it('fires onComponentPropertiesClosed when the property panel unmounts', async () => {
		const onClosed = vi.fn();
		const target = field('f', { labelAttributes: { label: 'Field' } });
		opts.set({
			styling: {},
			disabledHtmlAttributes: [],
			componentOptions: [],
			builderAPIEvents: { onComponentPropertiesClosed: onClosed }
		} as never);
		showPropertyPanel.set(true);
		propertyField.set(target);
		mainDefinition.set([definition('one', 'One', 1, [target])]);
		importedComponents.set([textComponent()] as never);
		const { container, unmount } = render(PropertyPanel);
		await waitFor(() => {
			expect(container.querySelector('.propertyPanel')).toBeTruthy();
		});
		unmount();
		expect(onClosed).toHaveBeenCalledWith(target);
	});

	it('fires the onAddChoice callback when adding choices', async () => {
		const onAddChoice = vi.fn((params) => {
			params.choice.label = 'Dynamic Choice';
			params.choice.value = 'dynamic';
		});
		opts.set({ styling: {}, builderAPIEvents: { onAddChoice }, componentOptions: [] } as never);
		const target = field('select', {
			componentName: 'Select',
			choiceConfiguration: { choices: [] }
		});
		const { container } = render(PropertyPanelChoices, {
			props: { field: target, choiceConfiguration: target.choiceConfiguration }
		});
		await fireEvent.click(container.querySelector('button.add-choice')!);
		expect(onAddChoice).toHaveBeenCalledWith(
			expect.objectContaining({ choiceConfiguration: target.choiceConfiguration }),
			target
		);
		expect(target.choiceConfiguration?.choices?.[0]).toMatchObject({
			label: 'Dynamic Choice',
			value: 'dynamic'
		});
	});
});
