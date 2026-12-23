import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import FieldSelector from '#lib/Conditions/UI/Common/FieldSelector.svelte';
import { mainDefinition } from '#lib/Utils/store';
import type { Field, FormDefinition } from '#lib/Utils/types';

function textField(id: string, label: string): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id },
		labelAttributes: { label }
	} as Field;
}

function makeDefinition(fields: Field[]): FormDefinition {
	return {
		tab: { id: 'one', label: 'One', tabOrder: 1 },
		rows: fields.map((field, index) => ({ rowID: index + 1, fields: [field] }))
	} as FormDefinition;
}

async function openDropdown(container: HTMLElement) {
	const toggle = container.querySelector('.sv-btn-indicator') as HTMLElement;
	await fireEvent.click(toggle);
	await tick();
	return Array.from(container.querySelectorAll('.sv-item--content')).map((node) =>
		node.textContent?.trim()
	);
}

describe('condition field dropdown labels', () => {
	it('shows field labels after fields are added while conditions are open', async () => {
		const definitions = [makeDefinition([textField('first', 'First Name')])];
		mainDefinition.set(definitions);

		const { container } = render(FieldSelector, {
			props: { selectedValues: '', multiple: false }
		});
		await tick();
		expect(await openDropdown(container)).toEqual(['First Name']);

		// Same update pattern as DefinitionManager.addFieldToTab: mutate array in place and notify store.
		const current = get(mainDefinition);
		current[0].rows.push(
			{
				rowID: 2,
				fields: [
					{
						componentName: 'Section',
						htmlAttributes: { id: 'section', name: 'section' },
						labelAttributes: { label: 'Details' }
					} as Field
				]
			},
			{
				rowID: 3,
				fields: [textField('last', 'Last Name')]
			}
		);
		mainDefinition.update(() => current);
		await tick();

		const labels = await openDropdown(container);
		expect(labels).toEqual(['First Name', 'Last Name']);
		expect(labels).not.toContain('undefined');
	});

	it('sets explicit label and value fields on condition dropdowns', () => {
		const textSelectors = [
			'src/lib/Conditions/UI/Common/FieldSelector.svelte',
			'src/lib/Conditions/UI/Actions/TabSelector.svelte',
			'src/lib/Conditions/UI/Actions/DO.svelte',
			'src/lib/Conditions/UI/Actions/ShowMessage.svelte',
			'src/lib/Conditions/UI/Actions/Calculation.svelte',
			'src/lib/Conditions/UI/Terms/State.svelte',
			'src/lib/Conditions/UI/Terms/TargetType.svelte'
		];

		for (const path of textSelectors) {
			const source = readFileSync(path, 'utf8');
			expect(source, path).toContain('labelField="text"');
			expect(source, path).toContain('valueField="value"');
		}

		const choicesSource = readFileSync(
			'src/lib/Conditions/UI/Common/ChoicesSelector.svelte',
			'utf8'
		);
		expect(choicesSource).toContain('labelField="label"');
		expect(choicesSource).toContain('valueField="value"');
	});
});
