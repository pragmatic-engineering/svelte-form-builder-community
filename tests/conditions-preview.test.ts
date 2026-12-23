import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import FormBuilder from '#lib/FormBuilder.svelte';
import Section from '#lib/Components/Section.svelte';
import Text from '#lib/Components/Text.svelte';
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
	numFormsMounted,
	optionsProcessorStore,
	opts,
	propertyField,
	reloadConditions,
	selectedField,
	showPropertyPanel,
	tabPropertiesOpen,
	view
} from '#lib/Utils/store';
import type { BuilderOptions, ComponentOptions, Field, FormDefinition } from '#lib/Utils/types';

function componentOption(
	componentName: 'Text' | 'Section',
	component: unknown
): ComponentOptions {
	return {
		componentName,
		customImport: Promise.resolve({ default: component }),
		htmlAttributes: {},
		dataAttributes: []
	} as ComponentOptions;
}

function field(id: string, componentName: 'Text' | 'Section', label: string): Field {
	return {
		componentName,
		htmlAttributes: { id, name: id, value: '' },
		labelAttributes: { label },
		dataAttributes: []
	} as Field;
}

async function chooseSvelecte(select: Element, label: string) {
	const root = select.closest('.svelecte') as HTMLElement;
	await fireEvent.click(root.querySelector('.sv-btn-indicator') as HTMLElement);
	await tick();
	const items = Array.from(
		root.querySelectorAll('.sv-item--wrap.in-dropdown')
	) as HTMLElement[];
	const target = items.find((item) => item.textContent?.trim() === label);
	if (!target) {
		throw new Error(`Option not found: ${label}`);
	}
	await fireEvent.click(target);
	await tick();
}

function headerButton(container: HTMLElement, text: string) {
	return Array.from(container.querySelectorAll('button.header-link')).find(
		(button) => button.textContent?.trim() === text
	) as HTMLButtonElement;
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
	numFormsMounted.set(0);
	optionsProcessorStore.set({} as never);
	opts.set({} as never);
	propertyField.set({} as Field);
	reloadConditions.set(false);
	selectedField.set(null);
	showPropertyPanel.set(false);
	tabPropertiesOpen.set(false);
	view.set('build');
});

describe('conditions in preview', () => {
	it('saves a hide-section condition from the UI, applies it in preview, and restores the conditions view', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			componentOptions: [
				componentOption('Text', Text),
				componentOption('Section', Section)
			],
			formDefinition: [
				{
					tab: { id: 'one', label: 'One', tabOrder: 1 },
					rows: [
						{ rowID: 1, fields: [field('section-one', 'Section', 'Section One')] },
						{ rowID: 2, fields: [field('first-a', 'Text', 'First A')] },
						{ rowID: 3, fields: [field('first-b', 'Text', 'First B')] },
						{ rowID: 4, fields: [field('section-two', 'Section', 'Section Two')] },
						{ rowID: 5, fields: [field('second-a', 'Text', 'Second A')] },
						{ rowID: 6, fields: [field('second-b', 'Text', 'Second B')] }
					]
				} as FormDefinition
			]
		};

		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => expect(get(componentsLoaded)).toBe(true));
		await waitFor(() => expect(container.querySelector('#first-a')).toBeTruthy());

		await fireEvent.click(headerButton(container, 'Conditions'));
		await tick();
		const addButton = Array.from(container.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === 'Add Condition'
		) as HTMLButtonElement;
		await fireEvent.click(addButton);
		await tick();

		const groups = container.querySelectorAll('.wrapper .group');
		const termGroup = groups[0] as HTMLElement;
		const actionGroup = groups[1] as HTMLElement;

		await chooseSvelecte(termGroup.querySelectorAll('.svelecte')[0], 'First A');
		const valueInput = Array.from(termGroup.querySelectorAll('input')).find(
			(input) => !input.classList.contains('sv-input--text')
		) as HTMLInputElement | undefined;
		expect(valueInput).toBeTruthy();
		await fireEvent.input(valueInput!, { target: { value: 'A' } });
		await tick();

		await chooseSvelecte(actionGroup.querySelectorAll('.svelecte')[0], 'Hide');
		await tick();
		const actionSelects = actionGroup.querySelectorAll('.svelecte');
		await chooseSvelecte(actionSelects[actionSelects.length - 1], 'Section Two');

		const saveButton = Array.from(container.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === 'Save'
		) as HTMLButtonElement;
		await fireEvent.click(saveButton);
		await waitFor(() => expect(container.textContent).toContain('Add Condition'));
		expect(get(opts).conditions).toHaveLength(1);

		await fireEvent.click(headerButton(container, 'Preview'));
		await waitFor(() => expect(get(view)).toBe('preview'));
		await waitFor(() => expect(container.querySelector('#first-a')).toBeTruthy());

		const sectionTwo = container.querySelector(
			'[data-sfb-section-id="section-two"]'
		) as HTMLElement;
		expect(sectionTwo.style.display).toBe('');

		const firstField = container.querySelector('#first-a') as HTMLInputElement;
		await fireEvent.input(firstField, { target: { value: 'A' } });
		await waitFor(() => expect(sectionTwo.style.display).toBe('none'));

		await fireEvent.input(firstField, { target: { value: '' } });
		await waitFor(() => expect(sectionTwo.style.display).toBe(''));

		await fireEvent.click(headerButton(container, 'Conditions'));
		await waitFor(() => expect(get(view)).toBe('conditions'));
		await waitFor(() => expect(container.textContent).toContain('Add Condition'));
		expect(container.textContent).toContain('First A');
		expect(container.textContent).toContain('Section Two');
	});
});
