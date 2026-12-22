import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import Toaster from '#lib/Toaster.svelte';
import Header from '#lib/Views/Header.svelte';
import QuickMenu from '#lib/Form/QuickMenu/QuickMenu.svelte';
import PropertyPanelChoices from '#lib/Form/PropertyPanel/PropertyPanelChoices.svelte';
import ComponentSelection from '#lib/ComponentSelection/ComponentSelection.svelte';
import { toast, getToastRegistry, DEFAULT_TOAST_DURATION } from '#lib/toast';
import { QuickMenuUtils } from '#lib/Form/QuickMenu/QuickMenuUtils';
import {
	componentSelectionPoppedOut,
	componentSelectionStyle,
	importedComponents,
	mainDefinition,
	mobilePanel,
	optionsProcessorStore,
	opts,
	propertyField,
	selectedField,
	setComponentSelectionCategory,
	showPropertyPanel,
	view
} from '#lib/Utils/store';
import type { Field, FormDefinition } from '#lib/Utils/types';

function field(id: string, label: string): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id },
		labelAttributes: { label }
	};
}

function definition(): FormDefinition[] {
	return [
		{
			tab: { id: 'tab-1', label: 'Tab One', tabOrder: 1 },
			rows: [
				{ rowID: 1, fields: [field('a', 'A'), field('b', 'B')] },
				{ rowID: 2, fields: [field('c', 'C')] }
			]
		}
	];
}

afterEach(() => {
	toast.dismiss();
});

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	toast.dismiss();
	toast.configure({ enabled: true, duration: DEFAULT_TOAST_DURATION });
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
	mainDefinition.set(definition());
	opts.set({
		activeTabOrderValue: 1,
		confirmRemoveField: false,
		styling: {},
		componentSelectionOptions: {}
	} as never);
	optionsProcessorStore.set({
		ImportComponent: vi.fn().mockResolvedValue(undefined)
	} as never);
	selectedField.set(null);
	propertyField.set({} as Field);
	showPropertyPanel.set(false);
	mobilePanel.set(null);
	view.set('build');
	componentSelectionPoppedOut.set(false);
	componentSelectionStyle.set({} as CSSStyleDeclaration);
	setComponentSelectionCategory.set('');
});

describe('Toaster and toast registry', () => {
	it('stores typed toasts and supports dismissal', () => {
		const id = toast.success('Saved');
		const errorId = toast.error('Failed');
		expect(getToastRegistry().items).toEqual([
			{ id, message: 'Saved', type: 'success', closeButton: false },
			{ id: errorId, message: 'Failed', type: 'error', closeButton: false }
		]);
		toast.warning('Careful', { closeButton: true });
		toast.info('FYI');
		expect(getToastRegistry().items.map((item) => item.type)).toEqual([
			'success',
			'error',
			'warning',
			'info'
		]);
		expect(getToastRegistry().items[2].closeButton).toBe(true);
		toast.dismiss(id);
		expect(getToastRegistry().items.some((item) => item.id === id)).toBe(false);
		toast.dismiss();
		expect(getToastRegistry().items).toEqual([]);
	});

	it('renders toasts with close buttons and supports bottom-center placement', async () => {
		const { container } = render(Toaster, {
			props: { position: 'bottom-center', closeButton: true, richColors: true }
		});
		const toastId = toast.success('Field added');
		await waitFor(() => {
			expect(container.textContent).toContain('Field added');
		});
		expect((container.firstElementChild as HTMLElement).style.bottom).toBe('8.5rem');
		const dismiss = container.querySelector('button[aria-label="Dismiss toast"]');
		expect(dismiss).toBeTruthy();
		await fireEvent.click(dismiss!);
		expect(getToastRegistry().items.some((item) => item.id === toastId)).toBe(false);
	});

	it('auto-dismisses toasts after the configured duration', () => {
		vi.useFakeTimers();
		try {
			toast.configure({ duration: 1000 });
			const toastId = toast.info('Temporary');
			expect(getToastRegistry().items.some((item) => item.id === toastId)).toBe(true);
			vi.advanceTimersByTime(999);
			expect(getToastRegistry().items.some((item) => item.id === toastId)).toBe(true);
			vi.advanceTimersByTime(1);
			expect(getToastRegistry().items.some((item) => item.id === toastId)).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});

	it('supports per-toast duration and keeps duration 0 toasts open', () => {
		vi.useFakeTimers();
		try {
			toast.configure({ duration: 1000 });
			const defaultId = toast.info('Default');
			const persistentId = toast.success('Stay', { duration: 0 });
			const shortId = toast.warning('Brief', { duration: 250 });
			vi.advanceTimersByTime(250);
			expect(getToastRegistry().items.some((item) => item.id === shortId)).toBe(false);
			expect(getToastRegistry().items.some((item) => item.id === defaultId)).toBe(true);
			expect(getToastRegistry().items.some((item) => item.id === persistentId)).toBe(true);
			vi.advanceTimersByTime(750);
			expect(getToastRegistry().items.some((item) => item.id === defaultId)).toBe(false);
			vi.advanceTimersByTime(5000);
			expect(getToastRegistry().items.some((item) => item.id === persistentId)).toBe(true);
		} finally {
			vi.useRealTimers();
		}
	});

	it('does not store toasts when disabled and clears existing ones', () => {
		toast.success('Before');
		toast.configure({ enabled: false });
		expect(getToastRegistry().items).toEqual([]);
		expect(toast.success('While disabled')).toBe(0);
		expect(getToastRegistry().items).toEqual([]);
		toast.configure({ enabled: true });
	});

	it('does not render the toaster when disabled', async () => {
		toast.configure({ enabled: false });
		const { container } = render(Toaster, { props: { position: 'bottom-center', closeButton: true } });
		await waitFor(() => {
			expect(container.querySelector('[aria-live="polite"]')).toBeNull();
		});
		toast.configure({ enabled: true });
	});
});

describe('Header', () => {
	it('renders accessible tab buttons and switches the active link', async () => {
		const onClick = vi.fn();
		const { container } = render(Header, {
			props: {
				selectedValue: 'build',
				links: [
					{ text: 'Build', value: 'build' },
					{ text: 'Preview', value: 'preview', onClick }
				]
			}
		});
		const buttons = container.querySelectorAll('button');
		expect(buttons).toHaveLength(2);
		expect(buttons[0].classList.contains('header-active')).toBe(true);
		expect(buttons[0].getAttribute('aria-current')).toBe('page');
		await fireEvent.click(buttons[1]);
		expect(onClick).toHaveBeenCalledOnce();
		await waitFor(() => {
			expect(buttons[1].classList.contains('header-active')).toBe(true);
			expect(buttons[1].getAttribute('aria-current')).toBe('page');
		});
	});
});

describe('QuickMenu and QuickMenuUtils', () => {
	it('selects and edits fields through the utility helper', () => {
		const target = get(mainDefinition)[0].rows[0].fields[0];
		QuickMenuUtils.selectField(target);
		expect(get(selectedField)).toBe(target);
		QuickMenuUtils.editField(target);
		expect(get(propertyField)).toBe(target);
		expect(get(showPropertyPanel)).toBe(true);
		QuickMenuUtils.editField(target);
		expect(get(showPropertyPanel)).toBe(false);
	});

	it('moves, duplicates, and deletes fields with semantic buttons', async () => {
		const tab = get(mainDefinition)[0].tab!;
		const target = get(mainDefinition)[0].rows[0].fields[0];
		const { container, component } = render(QuickMenu, {
			props: {
				field: target,
				tab,
				componentOptions: { componentName: 'Text' }
			}
		});
		const moveUp = container.querySelector('button[aria-label="Move field up"]') as HTMLButtonElement;
		const moveDown = container.querySelector('button[aria-label="Move field down"]') as HTMLButtonElement;
		expect(moveUp.disabled).toBe(true);
		expect(moveDown.disabled).toBe(false);

		await fireEvent.click(moveDown);
		expect(get(mainDefinition)[0].rows[0].fields.map((f) => f.htmlAttributes.id)).toEqual(['b', 'a']);
		expect(get(selectedField)?.htmlAttributes.id).toBe('a');

		await fireEvent.click(container.querySelector('button[aria-label="Duplicate field"]')!);
		await waitFor(() => {
			expect(get(mainDefinition)[0].rows[0].fields).toHaveLength(3);
		});
		const duplicated = get(mainDefinition)[0].rows[0].fields[2];
		expect(duplicated.htmlAttributes.id).not.toBe('a');
		expect(get(selectedField)?.htmlAttributes.id).toBe(duplicated.htmlAttributes.id);

		await fireEvent.click(container.querySelector('button[aria-label="Delete field"]')!);
		expect(get(mainDefinition)[0].rows.flatMap((r) => r.fields).some((f) => f.htmlAttributes.id === target.htmlAttributes.id)).toBe(false);
		void component;
	});

	it('shows a confirmation before deleting when enabled', async () => {
		opts.update((o) => ({ ...o, confirmRemoveField: true }));
		const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
		const tab = get(mainDefinition)[0].tab!;
		const target = get(mainDefinition)[0].rows[0].fields[0];
		const { container } = render(QuickMenu, {
			props: { field: target, tab, componentOptions: { componentName: 'Text' } }
		});
		await fireEvent.click(container.querySelector('button[aria-label="Delete field"]')!);
		expect(confirmSpy).toHaveBeenCalledOnce();
		expect(get(mainDefinition)[0].rows[0].fields).toHaveLength(2);
	});
});

describe('PropertyPanelChoices', () => {
	it('adds, edits, and deletes choices with labeled inputs', async () => {
		const target = field('select', 'Select');
		const configuration = { choices: [{ label: 'One', value: 'one' }] };
		const { container } = render(PropertyPanelChoices, {
			props: { field: target, choiceConfiguration: configuration }
		});
		expect(container.querySelectorAll('.choice-card')).toHaveLength(1);
		await fireEvent.click(container.querySelector('button.add-choice')!);
		expect(configuration.choices).toHaveLength(2);
		await waitFor(() => {
			expect(container.querySelectorAll('.choice-card')).toHaveLength(2);
		});
		const inputs = container.querySelectorAll('.choice-card input');
		await fireEvent.input(inputs[0], { target: { value: 'First' } });
		await fireEvent.input(inputs[1], { target: { value: 'first' } });
		expect(configuration.choices[0].label).toBe('First');
		expect(configuration.choices[0].value).toBe('first');
		await fireEvent.click(container.querySelectorAll('.delete-choice')[1]);
		expect(configuration.choices).toHaveLength(1);
		expect(container.querySelectorAll('.choice-card')).toHaveLength(1);
	});
});

describe('ComponentSelection mobile palette', () => {
	it('adds a field by tapping it in a bottom sheet', async () => {
		mobilePanel.set('add');
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const textButton = container.querySelector(
			'button[aria-label="Add Text field"]'
		) as HTMLButtonElement;
		expect(textButton).toBeTruthy();
		await fireEvent.click(textButton);
		await waitFor(() => {
			const fields = get(mainDefinition)[0].rows.flatMap((row) => row.fields);
			expect(fields.some((f) => f.componentName === 'Text' && f.htmlAttributes.id !== 'a' && f.htmlAttributes.id !== 'b')).toBe(true);
		});
		expect(get(selectedField)).toBeTruthy();
		expect(get(mobilePanel)).toBeNull();
	});

	it('filters fields with the search input and restores the list', async () => {
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const search = container.querySelector('input.keywordsearch') as HTMLInputElement;
		await fireEvent.input(search, { target: { value: 'color' } });
		await waitFor(() => {
			const buttons = [...container.querySelectorAll('button.component-selection')];
			expect(buttons.length).toBeGreaterThan(0);
			expect(buttons.every((button) => button.getAttribute('aria-label')?.toLowerCase().includes('color'))).toBe(true);
		});
		await fireEvent.input(search, { target: { value: '' } });
		await waitFor(() => {
			expect(container.querySelectorAll('button.component-selection').length).toBeGreaterThan(1);
		});
	});
});
