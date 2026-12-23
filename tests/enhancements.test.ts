import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';
import FormBuilder from '#lib/FormBuilder.svelte';
import ComponentSelection from '#lib/ComponentSelection/ComponentSelection.svelte';
import PropertyPanel from '#lib/Form/PropertyPanel/PropertyPanel.svelte';
import FileUpload from '#lib/Components/File Upload.svelte';
	import Text from '#lib/Components/Text.svelte';
	import Section from '#lib/Components/Section.svelte';
	import Button from '#lib/Components/Button.svelte';
import { ActionFactory } from '#lib/Conditions/Actions/ActionFactory';
import {
	allFields,
	collapsedSections,
	componentInstances,
	componentsLoaded,
	conditionManager,
	conditionResult,
	fieldRenderVersions,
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
import { toast } from '#lib/toast';
import {
	ConditionActionOption,
	ConditionMatchOn,
	TermOperator,
	type BuilderOptions,
	type ComponentOptions,
	type Condition,
	type ConditionAction,
	type Field,
	type FormDefinition
} from '#lib/Utils/types';

function textOption(extra: Partial<ComponentOptions> = {}): ComponentOptions {
	return {
		componentName: 'Text',
		customImport: Promise.resolve({ default: Text }),
		htmlAttributes: { required: false, class: '' },
		dataAttributes: [],
		...extra
	} as ComponentOptions;
}

function sectionOption(): ComponentOptions {
	return {
		componentName: 'Section',
		customImport: Promise.resolve({ default: Section }),
		htmlAttributes: {},
		dataAttributes: []
	} as ComponentOptions;
}

function buttonOption(): ComponentOptions {
	return {
		componentName: 'Button',
		customImport: Promise.resolve({ default: Button }),
		htmlAttributes: { class: '' },
		dataAttributes: []
	} as ComponentOptions;
}

function textField(id: string, extra: Partial<Field> = {}): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id, value: '' },
		labelAttributes: { label: id },
		dataAttributes: [],
		...extra
	} as Field;
}

function tab(id: string, label: string, tabOrder: number, rows: FormDefinition['rows']): FormDefinition {
	return { tab: { id, label, tabOrder }, rows };
}

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.clear();
	allFields.set([]);
	collapsedSections.set({});
	componentInstances.set({});
	componentsLoaded.set(false);
	conditionManager.set({ conditions: [], EvaluateFieldValue: vi.fn() } as never);
	conditionResult.set(null);
	fieldRenderVersions.set({});
	formMounted.set(false);
	importedComponents.set([]);
	mainDefinition.set([]);
	mobilePanel.set(null);
	numFormsMounted.set(0);
	optionsProcessorStore.set({
		ImportComponent: vi.fn().mockResolvedValue(undefined),
		ReLoadDefinition: vi.fn().mockResolvedValue(undefined)
	} as never);
	opts.set({ styling: {}, componentOptions: [] } as never);
	propertyField.set({} as Field);
	reloadConditions.set(false);
	selectedField.set(null);
	setComponentSelectionCategory.set('');
	showPropertyPanel.set(false);
	tabPropertiesOpen.set(false);
	view.set('build');
	toast.dismiss();
	toast.configure({ enabled: true, duration: 0 });
});

describe('condition display targets and new actions', () => {
	it('hides and shows a Header display field without clearing or disabling it', async () => {
		const header = {
			componentName: 'Header',
			htmlAttributes: { id: 'heading', name: 'heading' },
			labelAttributes: { label: 'Heading' },
			hidden: false
		} as Field;
		const action: ConditionAction = {
			id: 'hide-heading',
			action: ConditionActionOption.Hide,
			objectNames: ['heading']
		};
		const actionInstance = ActionFactory.GetAction({
			field: header,
			objectName: 'heading',
			action
		})!;
		expect(actionInstance).toBeTruthy();

		await actionInstance.Evaluate();
		expect(header.hidden).toBe(true);
		expect(header.htmlAttributes.disabled).not.toBe(true);
		expect(header.htmlAttributes.value).toBeUndefined();

		actionInstance.Undo();
		expect(header.hidden).toBe(false);
	});

	it('calls a named custom function on evaluate and undo', async () => {
		const handler = vi.fn();
		opts.set({ styling: {}, conditionActionHandlers: { myHook: handler } } as never);
		const field = textField('target');
		const action: ConditionAction = {
			id: 'custom-1',
			action: ConditionActionOption.CustomFunction,
			callbackName: 'myHook'
		};
		const actionInstance = ActionFactory.GetAction({ field, objectName: 'target', action })!;

		await actionInstance.Evaluate();
		expect(handler).toHaveBeenCalledWith({ action, field, phase: 'evaluate' });

		actionInstance.Undo();
		await waitFor(() => {
			expect(handler).toHaveBeenCalledWith({ action, field, phase: 'undo' });
		});
	});

	it('redirects through the condition action handler override', async () => {
		const handler = vi.fn();
		opts.set({ styling: {}, conditionActionHandlers: { redirect: handler } } as never);
		const field = textField('target');
		const action: ConditionAction = {
			id: 'redirect-1',
			action: ConditionActionOption.Redirect,
			url: 'https://example.com/thanks'
		};
		const actionInstance = ActionFactory.GetAction({ field, objectName: 'target', action })!;

		await actionInstance.Evaluate();
		expect(handler).toHaveBeenCalledWith({ action, field, phase: 'evaluate' });
	});

	it('focuses a target field', async () => {
		const button = document.createElement('button');
		button.id = 'focus-target';
		document.body.appendChild(button);
		const field = {
			componentName: 'Text',
			htmlAttributes: { id: 'focus-target', name: 'focus-target' },
			labelAttributes: { label: 'Focus target' }
		} as Field;
		const action: ConditionAction = {
			id: 'focus-1',
			action: ConditionActionOption.FocusField,
			objectNames: ['focus-target']
		};
		const actionInstance = ActionFactory.GetAction({ field, objectName: 'focus-target', action })!;

		await actionInstance.Evaluate();
		expect(document.activeElement).toBe(button);
		button.remove();
	});

	it('sends a webhook through the condition action handler override', async () => {
		const handler = vi.fn();
		opts.set({ styling: {}, conditionActionHandlers: { webhook: handler } } as never);
		const field = textField('target');
		const action: ConditionAction = {
			id: 'webhook-1',
			action: ConditionActionOption.Webhook,
			url: 'https://example.com/hook'
		};
		const actionInstance = ActionFactory.GetAction({ field, objectName: 'target', action })!;

		await actionInstance.Evaluate();
		expect(handler).toHaveBeenCalledWith({ action, field, phase: 'evaluate' });
	});

	it('shows and hides the result screen', async () => {
		const field = textField('target');
		const action: ConditionAction = {
			id: 'result-1',
			action: ConditionActionOption.ShowResult,
			message: { title: 'Thank you', text: 'We received your form.', type: 'success' }
		};
		const actionInstance = ActionFactory.GetAction({ field, objectName: 'target', action })!;

		await actionInstance.Evaluate();
		expect(get(conditionResult)).toEqual({
			title: 'Thank you',
			text: 'We received your form.',
			type: 'success'
		});

		actionInstance.Undo();
		expect(get(conditionResult)).toBeNull();
	});
});

describe('File Upload improvements', () => {
	function uploadField(dataAttributes: Field['dataAttributes'] = []): Field {
		return {
			componentName: 'File Upload',
			htmlAttributes: { id: 'upload', name: 'upload', multiple: true, accept: '' },
			labelAttributes: { label: 'Upload' },
			dataAttributes
		} as Field;
	}

	function setInputFiles(input: HTMLInputElement, files: File[]) {
		Object.defineProperty(input, 'files', {
			value: files,
			writable: true,
			configurable: true
		});
	}

	it('uses a custom upload handler and displays progress', async () => {
		const handler = vi.fn(async (file: File, context: { onProgress?: (value: number) => void }) => {
			context.onProgress?.(50);
			return { url: `https://uploads.example/${file.name}`, name: file.name };
		});
		opts.set({ styling: {}, fileUploadHandler: handler } as never);
		const field = uploadField();
		const { container, component } = render(FileUpload, {
			props: {
				field,
				componentOptions: { componentName: 'File Upload', htmlAttributes: {}, dataAttributes: [] },
				tab: { id: 'main', label: 'Main', tabOrder: 1 }
			}
		});
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		const file = new File(['hello'], 'hello.txt', { type: 'text/plain' });
		setInputFiles(input, [file]);
		await fireEvent.change(input);
		await waitFor(() => {
			expect(handler).toHaveBeenCalledWith(file, expect.objectContaining({ field }));
		});
		await waitFor(async () => {
			expect(await component.customGetUserData()).toEqual([
				{ url: 'https://uploads.example/hello.txt', name: 'hello.txt' }
			]);
		});
		expect(container.querySelector('.file-errors')).toBeNull();
		expect(container.querySelector('.upload-progress progress')).toBeTruthy();
	});

	it('validates file size and type limits with visible messages', async () => {
		const evaluated = vi.fn();
		conditionManager.set({ EvaluateFieldValue: evaluated } as never);
		const field = uploadField([
			{ name: 'maxFileSizeMB', value: 0.000001 },
			{ name: 'allowedFileTypes', value: '.pdf' }
		]);
		const { container, component } = render(FileUpload, {
			props: {
				field,
				componentOptions: { componentName: 'File Upload', htmlAttributes: {}, dataAttributes: [] },
				tab: { id: 'main', label: 'Main', tabOrder: 1 }
			}
		});
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
		setInputFiles(input, [file]);
		await fireEvent.change(input);
		await waitFor(() => {
			expect(container.querySelector('.file-errors')?.textContent).toContain('larger than');
			expect(container.querySelector('.file-errors')?.textContent).toContain('not an allowed file type');
		});
		expect(await component.customGetUserData()).toEqual([]);
		expect(evaluated).toHaveBeenCalled();
	});

	it('accepts dropped files', async () => {
		const evaluated = vi.fn();
		conditionManager.set({ EvaluateFieldValue: evaluated } as never);
		const field = uploadField();
		const { container, component } = render(FileUpload, {
			props: {
				field,
				componentOptions: { componentName: 'File Upload', htmlAttributes: {}, dataAttributes: [] },
				tab: { id: 'main', label: 'Main', tabOrder: 1 }
			}
		});
		const dropzone = container.querySelector('.file-dropzone') as HTMLElement;
		const file = new File(['dropped'], 'drop.txt', { type: 'text/plain' });
		const event = new Event('drop', { bubbles: true, cancelable: true }) as DragEvent;
		Object.defineProperty(event, 'dataTransfer', { value: { files: [file] } });
		dropzone.dispatchEvent(event);
		await waitFor(async () => {
			const uploaded = await component.customGetUserData();
			expect(uploaded).toHaveLength(1);
			expect(uploaded[0]).toMatchObject({ name: 'drop.txt' });
		});
		await waitFor(() => expect(evaluated).toHaveBeenCalled());
	});
});

describe('sections, pages, presets, themes, and render view', () => {
	it('collapses, expands, repeats, and removes a repeatable section in preview', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [textOption(), sectionOption()],
			view: 'preview',
			formDefinition: [
				tab('main', 'Main', 1, [
					{
						rowID: 1,
						fields: [
							{
								componentName: 'Section',
								htmlAttributes: { id: 'details', name: 'details' },
								labelAttributes: { label: 'Personal Details' },
								dataAttributes: [
									{ name: 'collapsible', value: true },
									{ name: 'collapsed', value: false },
									{ name: 'repeatable', value: true },
									{ name: 'repeatLabel', value: 'Member' },
									{ name: 'maxItems', value: 0 }
								]
							} as Field
						]
					},
					{
						rowID: 2,
						fields: [textField('member-name', { labelAttributes: { label: 'Name' } })]
					}
				])
			]
		};
		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('#member-name')).toBeTruthy();
			expect(container.querySelector('.sfb-section-header')).toBeTruthy();
		});

		const body = container.querySelector('.sfb-section-body') as HTMLElement;
		const collapseButton = container.querySelector(
			'button[aria-label="Collapse section"]'
		) as HTMLButtonElement;
		await fireEvent.click(collapseButton);
		await waitFor(() => expect(body.style.display).toBe('none'));
		await fireEvent.click(container.querySelector('button[aria-label="Expand section"]')!);
		await waitFor(() => expect(body.style.display).toBe(''));

		const addButton = container.querySelector(
			'button[aria-label="Add Member"]'
		) as HTMLButtonElement;
		await fireEvent.click(addButton);
		await waitFor(() => {
			expect(container.querySelector('#member-name-r2')).toBeTruthy();
			expect(container.querySelector('button[aria-label="Remove Member"]')).toBeTruthy();
		});
		expect(get(mainDefinition)[0].rows.length).toBeGreaterThan(2);

		await fireEvent.click(container.querySelector('button[aria-label="Remove Member"]')!);
		await waitFor(() => {
			expect(container.querySelector('#member-name-r2')).toBeNull();
		});
	});

	it('shows section usage help in the property panel', async () => {
		const sectionField = {
			componentName: 'Section',
			htmlAttributes: { id: 'details', name: 'details' },
			labelAttributes: { label: 'Details' },
			dataAttributes: []
		} as Field;
		importedComponents.set([
			{
				component: Section,
				componentOptions: sectionOption()
			}
		]);
		propertyField.set(sectionField);
		showPropertyPanel.set(true);
		const { container } = render(PropertyPanel);
		await waitFor(() => {
			expect(container.querySelector('.section-help')).toBeTruthy();
		});
		const help = container.querySelector('.section-help') as HTMLElement;
		expect(help.textContent).toContain('How to use Section');
		expect(help.textContent).toContain('rows below');
		expect(help.textContent).toContain('Collapsible');
		expect(help.textContent).toContain('Repeatable');
		expect(help.textContent).toMatch(/Max\s+Repeats/);
	});

	it('renders multiple fields in the same row inside a section in preview', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [textOption(), sectionOption()],
			view: 'preview',
			formDefinition: [
				tab('main', 'Main', 1, [
					{
						rowID: 1,
						fields: [
							{
								componentName: 'Section',
								htmlAttributes: { id: 'name-section', name: 'name-section' },
								labelAttributes: { label: 'Name' },
								dataAttributes: [
									{ name: 'collapsible', value: false },
									{ name: 'collapsed', value: false },
									{ name: 'repeatable', value: false }
								]
							} as Field
						]
					},
					{
						rowID: 2,
						fields: [
							textField('first-name', { labelAttributes: { label: 'First Name' } }),
							textField('last-name', { labelAttributes: { label: 'Last Name' } })
						]
					}
				])
			]
		};
		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('#first-name')).toBeTruthy();
			expect(container.querySelector('#last-name')).toBeTruthy();
		});

		const firstControl = container.querySelector(
			'[data-sfb-field-id="first-name"]'
		) as HTMLElement;
		const lastControl = container.querySelector(
			'[data-sfb-field-id="last-name"]'
		) as HTMLElement;
		const row = firstControl.closest('.svelte-fb-row') as HTMLElement;
		expect(row).toBe(lastControl.closest('.svelte-fb-row'));
		expect(row.querySelectorAll('[data-sfb-field-id]')).toHaveLength(2);
		expect(firstControl.classList.contains('svelte-fb-control')).toBe(true);
		expect(lastControl.classList.contains('svelte-fb-control')).toBe(true);
	});

	it('hides and shows a whole section from a condition', async () => {
		const condition: Condition = {
			id: 'hide-section',
			priority: 1,
			matchOn: ConditionMatchOn.All,
			terms: [
				{ id: 'trigger-filled', fieldName: 'trigger', termOperator: TermOperator.IsFilled }
			],
			actions: [
				{
					id: 'hide-section-action',
					action: ConditionActionOption.Hide,
					objectNames: ['details']
				}
			]
		};
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [textOption(), sectionOption()],
			view: 'preview',
			conditions: [condition],
			formDefinition: [
				tab('main', 'Main', 1, [
					{
						rowID: 1,
						fields: [textField('trigger', { labelAttributes: { label: 'Trigger' } })]
					},
					{
						rowID: 2,
						fields: [
							{
								componentName: 'Section',
								htmlAttributes: { id: 'details', name: 'details' },
								labelAttributes: { label: 'Details' },
								dataAttributes: [
									{ name: 'collapsible', value: true },
									{ name: 'collapsed', value: false },
									{ name: 'repeatable', value: false }
								]
							} as Field
						]
					},
					{
						rowID: 3,
						fields: [textField('section-field', { labelAttributes: { label: 'Inside' } })]
					}
				])
			]
		};
		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('#trigger')).toBeTruthy();
			expect(container.querySelector('#section-field')).toBeTruthy();
		});
		const section = container.querySelector('[data-sfb-section-id="details"]') as HTMLElement;

		await fireEvent.input(container.querySelector('#trigger') as HTMLInputElement, {
			target: { value: 'hide' }
		});
		await waitFor(() => {
			expect(section.style.display).toBe('none');
		});

		await fireEvent.input(container.querySelector('#trigger') as HTMLInputElement, {
			target: { value: '' }
		});
		await waitFor(() => {
			expect(section.style.display).toBe('');
		});
	});

	it('validates the current page before next/tab navigation and shows progress', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			enableTabs: true,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [textOption()],
			view: 'preview',
			formDefinition: [
				tab('one', 'One', 1, [
					{
						rowID: 1,
						fields: [
							textField('first', {
								labelAttributes: { label: 'First' },
								htmlAttributes: { id: 'first', name: 'first', value: '', required: true }
							})
						]
					}
				]),
				tab('two', 'Two', 2, [
					{
						rowID: 1,
						fields: [textField('second', { labelAttributes: { label: 'Second' } })]
					}
				])
			]
		};
		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('#first')).toBeTruthy();
			expect(container.querySelector('.page-progress')?.textContent).toContain('Page 1 of 2');
		});

		await fireEvent.click(container.querySelector('button[aria-label="Next page"]')!);
		await waitFor(() => {
			expect(container.querySelector('.page-errors')?.textContent).toContain('First is required');
			expect(get(opts).activeTabOrderValue).toBe(1);
		});

		await fireEvent.input(container.querySelector('#first') as HTMLInputElement, {
			target: { value: 'ok' }
		});
		await fireEvent.click(container.querySelector('button[aria-label="Next page"]')!);
		await waitFor(() => {
			expect(get(opts).activeTabOrderValue).toBe(2);
			expect(container.querySelector('.page-progress')?.textContent).toContain('Page 2 of 2');
		});
		expect(container.querySelector('button[aria-label="Next page"]')).toBeNull();
		await fireEvent.click(container.querySelector('button[aria-label="Previous page"]')!);
		await waitFor(() => {
			expect(get(opts).activeTabOrderValue).toBe(1);
			expect(container.querySelector('.page-progress')?.textContent).toContain('Page 1 of 2');
		});
	});

	it('inserts built-in and custom field presets from the palette', async () => {
		opts.set({
			activeTabOrderValue: 1,
			enableTabs: true,
			styling: {},
			componentOptions: [],
			fieldPresets: [
				{
					id: 'custom-note',
					label: 'Custom Note',
					description: 'A custom preset',
					rows: [[{ componentName: 'Text', labelAttributes: { label: 'Note' } }]]
				}
			]
		} as never);
		mainDefinition.set([tab('main', 'Main', 1, [])]);
		const { container } = render(ComponentSelection, { props: { sheet: true } });
		const select = await waitFor(() => {
			const element = container.querySelector(
				'select[aria-label="Field categories"]'
			) as HTMLSelectElement;
			expect([...element.options].some((option) => option.value === 'preset:contact-details')).toBe(
				true
			);
			expect([...element.options].some((option) => option.value === 'preset:custom-note')).toBe(
				true
			);
			return element;
		});
		await fireEvent.change(select, { target: { value: 'preset:contact-details' } });
		const presetButton = await waitFor(() => {
			const button = container.querySelector(
				'button[aria-label="Add Contact Details preset"]'
			) as HTMLButtonElement;
			expect(button).toBeTruthy();
			return button;
		});
		await fireEvent.click(presetButton);
		await waitFor(() => {
			const rows = get(mainDefinition)[0].rows;
			expect(rows).toHaveLength(2);
			expect(rows.flatMap((row) => row.fields.map((field) => field.labelAttributes?.label))).toEqual([
				'Full Name',
				'Email Address',
				'Phone Number'
			]);
		});
		expect(get(selectedField)).toBeTruthy();
	});

	it('renders a form without builder UI in render view and exposes theme options', async () => {
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [textOption()],
			view: 'render',
			theme: 'Dark',
			customClass: 'my-form',
			cssVariables: { accent: '#ff0000', '--sfb-border': '#123456' },
			customCss: '.my-custom-rule { color: red; }',
			formDefinition: [
				tab('main', 'Main', 1, [
					{
						rowID: 1,
						fields: [textField('first', { labelAttributes: { label: 'First' } })]
					}
				])
			]
		};
		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('#first')).toBeTruthy();
		});
		const root = container.querySelector('.svelte-fb-root') as HTMLElement;
		expect(container.querySelector('.svelte-fb-main-header')).toBeNull();
		expect(container.querySelector('.svelte-fb-palette-panel')).toBeNull();
		expect(container.querySelector('.svelte-fb-mobile-dock')).toBeNull();
		expect(root.getAttribute('data-sfb-view')).toBe('render');
		expect(root.getAttribute('data-sfb-theme')).toBe('Dark');
		expect(root.classList.contains('my-form')).toBe(true);
		expect(root.style.getPropertyValue('--sfb-accent')).toBe('#ff0000');
		expect(root.style.getPropertyValue('--sfb-border')).toBe('#123456');
		expect(document.head.querySelector('style[data-sfb-custom-css]')?.textContent).toContain(
			'.my-custom-rule'
		);
	});

	it('submits validated render-view form data through onSubmit', async () => {
		const onSubmit = vi.fn();
		const options: Partial<BuilderOptions> = {
			activeTabOrderValue: 1,
			confirmRemoveField: false,
			confirmRemoveTab: false,
			disabledViews: { conditions: true },
			componentOptions: [textOption(), buttonOption()],
			view: 'render',
			onSubmit,
			formDefinition: [
				tab('main', 'Main', 1, [
					{
						rowID: 1,
						fields: [
							textField('first', {
								labelAttributes: { label: 'First' },
								htmlAttributes: { id: 'first', name: 'first', value: 'Ada' }
							}),
							{
								componentName: 'Button',
								htmlAttributes: { id: 'send', name: 'send', type: 'submit', class: '' },
								labelAttributes: { label: 'Send' }
							} as Field
						]
					}
				])
			]
		};
		const { container } = render(FormBuilder, { props: { options } });
		await waitFor(() => {
			expect(container.querySelector('#first')).toBeTruthy();
		});
		const form = container.querySelector('form.svelte-fb-render-form') as HTMLFormElement;
		expect(form).toBeTruthy();
		await fireEvent.submit(form);
		await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
		const data = onSubmit.mock.calls[0][0] as Array<{ name: string; value: unknown }>;
		expect(data.find((entry) => entry.name === 'first')?.value).toBe('Ada');
	});
});
