import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import FormBuilder from '#lib/FormBuilder.svelte';
import FixtureField from './FixtureField.svelte';
import {
	allFields,
	componentInstances,
	componentsLoaded,
	conditionManager,
	formMounted,
	importedComponents,
	mainDefinition,
	mobilePanel,
	numFormsMounted,
	opts,
	selectedField,
	showPropertyPanel,
	view
} from '#lib/Utils/store';
import type { BuilderOptions, Field } from '#lib/Utils/types';

function createOptions(): Partial<BuilderOptions> {
	return {
		activeTabOrderValue: 1,
		confirmRemoveField: false,
		confirmRemoveTab: false,
		disabledViews: { conditions: true },
		componentOptions: [
			{
				componentName: 'Text',
				customImport: Promise.resolve({ default: FixtureField }),
				htmlAttributes: { required: false, class: '' },
				dataAttributes: []
			}
		],
		formDefinition: [
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [
					{
						rowID: 1,
						fields: [
							{
								componentName: 'Text',
								htmlAttributes: { id: 'field-1', name: 'field-1' },
								labelAttributes: { label: 'First' }
							} as Field
						]
					}
				]
			}
		]
	};
}

beforeEach(() => {
	localStorage.clear();
	componentsLoaded.set(false);
	importedComponents.set([]);
	mainDefinition.set([]);
	componentInstances.set({});
	allFields.set([]);
	numFormsMounted.set(0);
	formMounted.set(false);
	selectedField.set(null);
	mobilePanel.set(null);
	view.set('build');
	conditionManager.set({ conditions: [] } as never);
	opts.set({} as never);
});

describe('FormBuilder integration', () => {
	it('renders the builder, selects fields, and uses the mobile dock workflow', async () => {
		const { container } = render(FormBuilder, { props: { options: createOptions() } });

		await waitFor(() => {
			expect(container.querySelector('[data-sfb-field-id="field-1"]')).toBeTruthy();
		});

		const control = container.querySelector('[data-sfb-field-id="field-1"]') as HTMLElement;
		await fireEvent.click(control);
		await waitFor(() => {
			expect(control.classList.contains('selected')).toBe(true);
		});

		const dock = container.querySelector('.svelte-fb-mobile-dock') as HTMLElement;
		expect(dock).toBeTruthy();
		expect(dock.textContent).toContain('First');
		expect(get(selectedField)?.htmlAttributes.id).toBe('field-1');

		// Open the add-field bottom sheet, then close it with Escape.
		const addButton = [...dock.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Add field'
		)!;
		await fireEvent.click(addButton);
		await waitFor(() => {
			expect(container.querySelector('[role="dialog"][aria-label="Add field"]')).toBeTruthy();
		});
		await fireEvent.keyDown(window, { key: 'Escape' });
		await waitFor(() => {
			expect(container.querySelector('[role="dialog"][aria-label="Add field"]')).toBeNull();
		});

		// Add a field by tapping it in the sheet.
		await fireEvent.click(addButton);
		await waitFor(() => {
			expect(container.querySelector('[role="dialog"]')).toBeTruthy();
		});
		const paletteButton = container.querySelector(
			'[role="dialog"] button[aria-label="Add Text field"]'
		) as HTMLButtonElement;
		await fireEvent.click(paletteButton);
		await waitFor(() => {
			expect(get(mainDefinition)[0].rows.flatMap((row) => row.fields)).toHaveLength(2);
			expect(container.querySelector('[role="dialog"]')).toBeNull();
		});
		expect(get(selectedField)).toBeTruthy();
		expect(get(selectedField)?.htmlAttributes.id).not.toBe('field-1');

		// Open and close the edit property sheet.
		const editButton = [...dock.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Edit field'
		)!;
		await fireEvent.click(editButton);
		await waitFor(() => {
			expect(container.querySelector('.propertyPanel')).toBeTruthy();
		});
		const closeProperties = container.querySelector(
			'button[aria-label="Close properties"]'
		) as HTMLButtonElement;
		await fireEvent.click(closeProperties);
		await waitFor(() => {
			expect(get(showPropertyPanel)).toBe(false);
			expect(get(mobilePanel)).toBeNull();
		});

		// Duplicate and delete from the dock.
		const duplicateButton = dock.querySelector('button[aria-label="Duplicate field"]')!;
		await fireEvent.click(duplicateButton);
		await waitFor(() => {
			expect(get(mainDefinition)[0].rows.flatMap((row) => row.fields)).toHaveLength(3);
		});
		const deleteButton = dock.querySelector('button[aria-label="Delete field"]')!;
		await fireEvent.click(deleteButton);
		await waitFor(() => {
			expect(get(mainDefinition)[0].rows.flatMap((row) => row.fields)).toHaveLength(2);
		});
		expect(get(mainDefinition)[0].rows[0].fields[0].htmlAttributes.id).toBe('field-1');
	});

	it('switches views and renders a preview form', async () => {
		const { container } = render(FormBuilder, { props: { options: createOptions() } });
		await waitFor(() => {
			expect(container.querySelectorAll('.header-link').length).toBeGreaterThan(1);
		});
		const previewButton = [...container.querySelectorAll('.header-link')].find(
			(button) => button.textContent?.trim() === 'Preview'
		) as HTMLButtonElement;
		await fireEvent.click(previewButton);
		await waitFor(() => {
			expect(get(view)).toBe('preview');
		});
		expect(container.querySelector('input#field-1')).toBeTruthy();
	});
});
