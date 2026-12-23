import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import FormBuilder from '#lib/FormBuilder.svelte';
import Text from '#lib/Components/Text.svelte';
import { BuilderAPI, RenderAPI, reloadFormDefinition } from '#lib/index';
import type {
	BuilderOptions,
	ComponentOptions,
	Condition,
	Field,
	FormDefinition
} from '#lib/Utils/types';
import {
	allFields,
	builderMountCount,
	collapsedSections,
	componentInstances,
	componentsLoaded,
	conditionManager,
	conditionResult,
	fieldRenderVersions,
	importedComponents,
	mainDefinition,
	mobilePanel,
	optionsProcessorStore,
	opts,
	propertyField,
	reloadConditions,
	selectedField,
	showPropertyPanel,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import { ConditionMatchOn, TermOperator } from '#lib/Utils/types';

function textOption(componentName: 'Text' | 'Number' = 'Text'): ComponentOptions {
	return {
		componentName,
		customImport: Promise.resolve({ default: Text }),
		htmlAttributes: { required: false, class: '' },
		dataAttributes: []
	} as ComponentOptions;
}

function field(id: string, label: string, componentName: 'Text' | 'Number' = 'Text'): Field {
	return {
		componentName,
		htmlAttributes: { id, name: id, value: '' },
		labelAttributes: { label },
		dataAttributes: []
	} as Field;
}

function definition(id: string, label: string, fields: Field[]): FormDefinition[] {
	return [
		{
			tab: { id, label, tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
}

function builderOptions(
	formDefinition: FormDefinition[],
	overrides: Partial<BuilderOptions> = {}
): Partial<BuilderOptions> {
	return {
		activeTabOrderValue: 1,
		confirmRemoveField: false,
		confirmRemoveTab: false,
		disabledViews: { conditions: true },
		componentOptions: [textOption()],
		formDefinition,
		...overrides
	};
}

function fieldIdsFromDefinitionData(): string[] {
	const exported = JSON.parse(BuilderAPI.getDefinitionData(0)) as {
		formDefinition: FormDefinition[];
	};
	return exported.formDefinition.flatMap((item) =>
		item.rows.flatMap((row) => row.fields.map((item) => String(item.htmlAttributes.id)))
	);
}

beforeEach(() => {
	localStorage.clear();
	allFields.set([]);
	builderMountCount.set(0);
	collapsedSections.set({});
	componentInstances.set({});
	componentsLoaded.set(false);
	conditionManager.set({ conditions: [] } as never);
	conditionResult.set(null);
	fieldRenderVersions.set({});
	importedComponents.set([]);
	mainDefinition.set([]);
	mobilePanel.set(null);
	optionsProcessorStore.set({} as never);
	opts.set({} as never);
	propertyField.set({} as Field);
	reloadConditions.set(false);
	selectedField.set(null);
	showPropertyPanel.set(false);
	tabPropertiesOpen.set(false);
	view.set('build');
});

describe('form definition loading and reloading', () => {
	it('loads definition B when a new FormBuilder mounts after definition A unmounts', async () => {
		const first = render(FormBuilder, {
			props: { options: builderOptions(definition('a', 'A', [field('a-field', 'A Field')])) }
		});
		await waitFor(() => {
			expect(first.container.querySelector('#a-field')).toBeTruthy();
		});
		expect(get(componentsLoaded)).toBe(true);
		first.unmount();

		const second = render(FormBuilder, {
			props: { options: builderOptions(definition('b', 'B', [field('b-field', 'B Field')])) }
		});

		await waitFor(() => {
			expect(second.container.querySelector('#b-field')).toBeTruthy();
			expect(second.container.querySelector('#a-field')).toBeNull();
		});
		expect(fieldIdsFromDefinitionData()).toEqual(['b-field']);
	});

	it('reloads from A to B through reloadFormDefinition and serializes answers for B', async () => {
		const { container } = render(FormBuilder, {
			props: {
				options: builderOptions(definition('a', 'A', [field('a-field', 'A Field')]), {
					view: 'render'
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('#a-field')).toBeTruthy();
		});

		await reloadFormDefinition(definition('b', 'B', [field('b-field', 'B Field')]));

		await waitFor(() => {
			expect(container.querySelector('#b-field')).toBeTruthy();
			expect(container.querySelector('#a-field')).toBeNull();
		});

		const input = container.querySelector('#b-field') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'Answer for B' } });
		await waitFor(() => {
			expect(input.value).toBe('Answer for B');
		});

		const answers = JSON.parse(await RenderAPI.getData());
		expect(answers).toEqual([
			{
				name: 'b-field',
				componentName: 'Text',
				value: 'Answer for B'
			}
		]);
	});

	it('imports and renders a component used only by the second definition', async () => {
		const first = render(FormBuilder, {
			props: { options: builderOptions(definition('a', 'A', [field('a-field', 'A Field')])) }
		});
		await waitFor(() => {
			expect(first.container.querySelector('#a-field')).toBeTruthy();
		});
		expect(
			get(importedComponents).map((item) => item.componentOptions.componentName)
		).not.toContain('Number');
		first.unmount();

		const second = render(FormBuilder, {
			props: {
				options: builderOptions(
					definition('b', 'B', [field('number-field', 'Number Field', 'Number')]),
					{ componentOptions: [textOption('Text'), textOption('Number')] }
				)
			}
		});

		await waitFor(() => {
			expect(second.container.querySelector('#number-field')).toBeTruthy();
		});
		expect(get(importedComponents).map((item) => item.componentOptions.componentName)).toContain(
			'Number'
		);
	});

	it('renders view render after a build view loaded another definition', async () => {
		const first = render(FormBuilder, {
			props: { options: builderOptions(definition('a', 'A', [field('a-field', 'A Field')])) }
		});
		await waitFor(() => {
			expect(first.container.querySelector('#a-field')).toBeTruthy();
		});
		first.unmount();

		const second = render(FormBuilder, {
			props: {
				options: builderOptions(definition('b', 'B', [field('b-field', 'B Field')]), {
					view: 'render'
				})
			}
		});

		await waitFor(() => {
			expect(second.container.querySelector('#b-field')).toBeTruthy();
		});
		expect(second.container.querySelector('#a-field')).toBeNull();
		expect(second.container.querySelector('.svelte-fb-main-header')).toBeNull();
		const root = second.container.querySelector('.svelte-fb-root') as HTMLElement;
		expect(root.getAttribute('data-sfb-view')).toBe('render');
	});

	it('clears the selected field, open panels, and stale conditions on reload', async () => {
		const oldCondition: Condition = {
			id: 'condition-a',
			priority: 1,
			matchOn: ConditionMatchOn.All,
			terms: [
				{
					id: 'term-a',
					fieldName: 'a-field',
					termOperator: TermOperator.Equals,
					value: 'x'
				}
			],
			actions: []
		};

		const { container } = render(FormBuilder, {
			props: {
				options: builderOptions(definition('a', 'A', [field('a-field', 'A Field')]), {
					conditions: [oldCondition]
				})
			}
		});
		await waitFor(() => {
			expect(container.querySelector('#a-field')).toBeTruthy();
			expect(get(conditionManager).conditions).toHaveLength(1);
		});

		const control = container.querySelector('[data-sfb-field-id="a-field"]') as HTMLElement;
		await fireEvent.click(control);
		await waitFor(() => {
			expect(get(selectedField)?.htmlAttributes.id).toBe('a-field');
		});

		showPropertyPanel.set(true);
		tabPropertiesOpen.set(true);
		mobilePanel.set('edit');
		conditionResult.set({ text: 'Old result' });

		await reloadFormDefinition({
			formDefinition: definition('b', 'B', [field('b-field', 'B Field')])
		});

		await waitFor(() => {
			expect(container.querySelector('#b-field')).toBeTruthy();
		});
		expect(get(selectedField)).toBeNull();
		expect(get(showPropertyPanel)).toBe(false);
		expect(get(mobilePanel)).toBeNull();
		expect(get(tabPropertiesOpen)).toBe(false);
		expect(get(conditionResult)).toBeNull();
		expect(get(opts).conditions).toBeUndefined();
		expect(get(conditionManager).conditions).toHaveLength(0);
		const exported = JSON.parse(BuilderAPI.getDefinitionData(0)) as { conditions: Condition[] };
		expect(exported.conditions).toEqual([]);
	});

	it('rejects reloadFormDefinition with a clear error when no builder is mounted', async () => {
		await expect(reloadFormDefinition([])).rejects.toThrow(
			'Cannot reload the form definition: no FormBuilder is mounted.'
		);
	});

	it('keeps existing single-form behavior unchanged', async () => {
		const { container } = render(FormBuilder, {
			props: { options: builderOptions(definition('a', 'A', [field('a-field', 'A Field')])) }
		});
		await waitFor(() => {
			expect(container.querySelector('#a-field')).toBeTruthy();
		});

		const control = container.querySelector('[data-sfb-field-id="a-field"]') as HTMLElement;
		await fireEvent.click(control);
		await waitFor(() => {
			expect(get(selectedField)?.htmlAttributes.id).toBe('a-field');
		});

		const input = container.querySelector('#a-field') as HTMLInputElement;
		await fireEvent.input(input, { target: { value: 'Single form answer' } });
		await waitFor(() => {
			expect(input.value).toBe('Single form answer');
		});
		expect(fieldIdsFromDefinitionData()).toEqual(['a-field']);
	});
});
