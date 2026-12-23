import {
	allFields,
	collapsedSections,
	componentInstances,
	componentsLoaded,
	conditionManager,
	conditionResult,
	fieldRenderVersions,
	importedComponents,
	mainDefinition,
	mobilePanel,
	opts,
	propertyField,
	reloadConditions,
	selectedField,
	showPropertyPanel,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import { get } from 'svelte/store';
import { TabManager } from '#lib/Tabs/TabManager';
import merge from 'lodash.merge';
import cloneDeep from 'lodash.clonedeep';

import { ConditionManager } from '#lib/lib/ConditionManager';
import { DefinitionManager } from '#lib/lib/DefinitionManager';
import {
	defaultHTMLAttributes,
	defaultDataAttributes,
	defaultDisableStandardHTMLValidityCheck,
	defaultHasChoices,
	defaultNoTooltipProperties,
	defaultDisabledHTMLAttributes,
	GetComponentSelectionMetaData
} from '#lib/lib/DefaultAttributeMap';

import type { BuilderOptions, ComponentOptions, Field } from '#lib/Utils/types';
import { ThemeMap } from '#lib/Utils/Misc/Theme';
import type { FormComponentsType, FormDefinition, FormTab } from '#lib/Utils/types';
import { DynamicImportMap } from '#lib/Utils/Misc/flavor';

export class OptionsProcessor {
	usedComponents: FormComponentsType[] = [];
	constructor(public opts: BuilderOptions) {}

	static loadDefaults(options: BuilderOptions) {
		const defaults: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			enableTabs: true,
			confirmRemoveField: true,
			confirmRemoveTab: true,
			toastOptions: {
				enabled: true,
				duration: 4000,
				position: 'bottom-center',
				richColors: true,
				closeButton: true
			}
		};

		//Set theme
		if (options.theme) {
			defaults.styling = ThemeMap[options.theme];
		}

		if (options.styling) {
			defaults.styling = options.styling;
		}

		if (!defaults.styling) {
			defaults.styling = ThemeMap['Default'];
		}

		if (!options.formDefinition) {
			options.formDefinition = [];
		}

		//options = Object.assign({}, defaults, options);
		options = merge({}, defaults, options);

		opts.set(options);

		//Change default view if passed in
		view.set(options.view ?? 'build');
	}

	private ResetBuilderUIState() {
		selectedField.set(null);
		propertyField.set({} as Field);
		showPropertyPanel.set(false);
		mobilePanel.set(null);
		tabPropertiesOpen.set(false);
		conditionResult.set(null);
		collapsedSections.set({});
	}

	async init() {
		this.ResetBuilderUIState();
		allFields.set([]);
		componentInstances.set({});
		fieldRenderVersions.set({});

		await this.InitialComponentLoad();
		await this.ProcessFormDefinition();
		this.EnsureActiveTab();

		componentsLoaded.set(true);
	}

	private async InitialComponentLoad() {
		for (const definition of this.opts.formDefinition ?? []) {
			for (const row of definition.rows ?? []) {
				for (const field of row.fields ?? []) {
					await this.ImportComponent(field.componentName);
				}
			}
		}
	}

	private IsComponentLoaded(componentName: string) {
		return get(importedComponents).some((x) => x.componentOptions.componentName == componentName);
	}

	public async ImportComponent(componentName: FormComponentsType) {
		if (this.IsComponentLoaded(componentName)) {
			return;
		}

		const componentOptions = this.LoadComponent(componentName);

		try {
			const obj = componentOptions.customImport
				? await componentOptions.customImport
				: await DynamicImportMap[componentName];

			if (!obj || !obj.default) {
				console.error(`No component found for ${componentName}`);
				return;
			}

			this.MergeComponentAttributes(componentOptions);

			const componentImport = {
				component: obj.default,
				componentOptions: componentOptions
			};

			importedComponents.update((componentMap) => [...componentMap, componentImport]);

			//Preserve each component's selection metadata for theme and palette use.
			if (!componentOptions.icon) {
				componentOptions.icon = GetComponentSelectionMetaData(componentName).icon;
			}

			if (this.opts.builderAPIEvents?.onComponentImported) {
				this.opts.builderAPIEvents?.onComponentImported.call(this, componentImport);
			}
		} catch (error) {
			console.error(error);
		}
	}

	//Merge any internal attributes into componentOptions
	private MergeComponentAttributes(componentOptions: ComponentOptions) {
		const internalHTMLAttributes = defaultHTMLAttributes[componentOptions.componentName];
		if (internalHTMLAttributes) {
			componentOptions.htmlAttributes = merge(
				{},
				internalHTMLAttributes,
				componentOptions.htmlAttributes
			);
			//componentOptions.htmlAttributes = Object.assign({}, obj.htmlAttributes, componentOptions.htmlAttributes);
		}

		const internalDataAttributes = defaultDataAttributes[componentOptions.componentName];
		if (internalDataAttributes) {
			if (!componentOptions.dataAttributes) {
				componentOptions.dataAttributes = [];
			}

			for (const attribute of internalDataAttributes) {
				//Overriding attributes that come from componentOptions matching on name
				const userOverrideAttribute = componentOptions.dataAttributes?.filter(
					(x) => x.name == attribute.name
				)[0];
				if (userOverrideAttribute) {
					// attribute = userOverrideAttribute;
					// componentOptions.dataAttributes = componentOptions.dataAttributes?.filter((x) => x != userOverrideAttribute);
				} else {
					//If not found, push to componentOptions
					componentOptions.dataAttributes?.push({ ...attribute });
				}
			}
		}

		//Map over some other special attributes
		componentOptions.disableStandardHTMLValidityCheck =
			componentOptions.disableStandardHTMLValidityCheck ??
			defaultDisableStandardHTMLValidityCheck[componentOptions.componentName];

		componentOptions.hasChoices =
			componentOptions.hasChoices ?? defaultHasChoices[componentOptions.componentName];

		componentOptions.noTooltipProperties =
			componentOptions.noTooltipProperties ??
			defaultNoTooltipProperties[componentOptions.componentName];

		//Combine disabled HTML Attributes
		const defaultDisabled = defaultDisabledHTMLAttributes[componentOptions.componentName] ?? [];
		componentOptions.disabledHtmlAttributes = [
			...(componentOptions.disabledHtmlAttributes ?? []),
			...defaultDisabled
		];
	}

	private LoadComponent(componentName: FormComponentsType): ComponentOptions {
		let componentOption: ComponentOptions = {
			componentName: componentName
		};

		//Pass in user defined options (or load user defined component) if found by matching Component Name
		const userDefinedComponentOptions = this.opts.componentOptions?.find(
			(x) => x.componentName == componentName
		);

		if (userDefinedComponentOptions) {
			componentOption = { ...componentOption, ...userDefinedComponentOptions };
		}

		this.opts.componentOptions?.push(componentOption);

		return componentOption;
	}

	// Instantiate provided components to test they conform to a required interface
	// private IsComponentValid(obj: any, importPath: string, testElement: HTMLElement | null) {
	// 	let valid = true;
	// 	try {
	// 		let testInstance = new obj.default({ target: testElement });
	// 		if (!testInstance.hasOwnProperty('field')) {
	// 			console.error(
	// 				`Component ${importPath} is not valid. Add 'export let field: Field' as a prop`
	// 			);
	// 			valid = false;
	// 		}
	// 		testInstance = null;
	// 	} catch (error) {
	// 		console.error(error);
	// 		console.error(`Component ${importPath} could not be instantiated.`);
	// 		valid = false;
	// 	}

	// 	return valid;
	// }

	private async ProcessFormDefinition() {
		if (!Array.isArray(this.opts.formDefinition)) {
			this.opts.formDefinition = [];
		}

		//Setup default tab if starting with empty definition
		if (!this.opts.formDefinition.length) {
			const definition: FormDefinition = { rows: [] };
			this.SetupDefaultTab(definition);
			this.opts.formDefinition.push(definition);
		}

		for (const definitions of this.opts.formDefinition) {
			if (!definitions.rows) {
				definitions.rows = [];
			}

			if (!this.opts.enableTabs && !definitions.tab) {
				this.SetupDefaultTab(definitions);
			}

			TabManager.MergeTabAttributes(definitions.tab);

			definitions.rows.forEach((row) => {
				if (!Array.isArray(row.fields)) {
					row.fields = [];
				}
				row.fields.forEach((field) => {
					DefinitionManager.processField(field);
				});
			});
		}

		mainDefinition.set(this.opts.formDefinition);
		conditionManager.set(new ConditionManager());
	}

	private EnsureActiveTab() {
		const currentOptions = get(opts);
		const definitions = get(mainDefinition);
		const hasActiveTab = definitions.some(
			(item) => item.tab?.tabOrder == currentOptions.activeTabOrderValue
		);
		if (!hasActiveTab) {
			const nextOrder = definitions.find((item) => item.tab)?.tab?.tabOrder ?? 1;
			opts.update((current) => ({ ...current, activeTabOrderValue: nextOrder }));
			this.opts = get(opts);
		}
	}

	public async ReLoadDefinition(definition: BuilderOptions) {
		this.ResetBuilderUIState();

		const currentOptions = get(opts);
		const previousConditions = currentOptions.conditions;
		const importedDefinition = Array.isArray(definition?.formDefinition)
			? cloneDeep(definition.formDefinition)
			: [];
		const importedConditions = definition?.conditions
			? cloneDeep(definition.conditions)
			: undefined;

		currentOptions.formDefinition = importedDefinition;
		currentOptions.conditions = importedConditions;
		// Keep the processor on the current store object; settings updates can replace it.
		this.opts = currentOptions;

		await this.InitialComponentLoad();
		await this.ProcessFormDefinition();
		this.EnsureActiveTab();

		if (importedConditions?.length || previousConditions?.length) {
			reloadConditions.set(true);
		}
	}

	private SetupDefaultTab(definition: FormDefinition) {
		definition.tab = {} as FormTab;
		definition.tab.tabOrder = 1;
		definition.tab.label = 'Default';
		definition.tab.id = 'default';
	}
}
