import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import Audio from '#lib/Components/Audio.svelte';
import AutoComplete from '#lib/Components/AutoComplete.svelte';
import Button from '#lib/Components/Button.svelte';
import Canvas from '#lib/Components/Canvas.svelte';
import CheckboxGroup from '#lib/Components/Checkbox Group.svelte';
import Color from '#lib/Components/Color.svelte';
import DateField from '#lib/Components/Date.svelte';
import DateTime from '#lib/Components/DateTime.svelte';
import Divider from '#lib/Components/Divider.svelte';
import FileUpload from '#lib/Components/File Upload.svelte';
import Header from '#lib/Components/Header.svelte';
import Hidden from '#lib/Components/Hidden.svelte';
import Link from '#lib/Components/Link.svelte';
import Matrix from '#lib/Components/Matrix.svelte';
import Meter from '#lib/Components/Meter.svelte';
import Month from '#lib/Components/Month.svelte';
import NumberField from '#lib/Components/Number.svelte';
import Paragraph from '#lib/Components/Paragraph.svelte';
import Password from '#lib/Components/Password.svelte';
import Picture from '#lib/Components/Picture.svelte';
import Progress from '#lib/Components/Progress.svelte';
import RadioGroup from '#lib/Components/Radio Group.svelte';
import Range from '#lib/Components/Range.svelte';
import RichText from '#lib/Components/RichText.svelte';
import Select from '#lib/Components/Select.svelte';
import Signature from '#lib/Components/Signature.svelte';
import Stars from '#lib/Components/Stars.svelte';
import TextArea from '#lib/Components/Text Area.svelte';
import Text from '#lib/Components/Text.svelte';
import Time from '#lib/Components/Time.svelte';
import Video from '#lib/Components/Video.svelte';
import Week from '#lib/Components/Week.svelte';
import { RenderManager } from '#lib/lib/RenderManager';
import {
	componentInstances,
	conditionManager,
	mainDefinition,
	opts,
	view
} from '#lib/Utils/store';
import { FormComponents } from '#lib/Utils/types';
import type {
	ComponentOptions,
	CustomDataAttribute,
	Field,
	FormComponentsType,
	FormTab
} from '#lib/Utils/types';

vi.mock('@tinymce/tinymce-svelte', async () => ({
	default: (await import('./TinyMceStub.svelte')).default
}));

vi.mock('svelecte', async () => ({
	default: (await import('./SvelecteStub.svelte')).default
}));

vi.mock('signature_pad', () => {
	class FakeSignaturePad {
		static instances: FakeSignaturePad[] = [];
		canvas: HTMLCanvasElement;
		options: unknown;
		listeners: Record<string, Array<(...args: any[]) => void>> = {};
		data: unknown[] = [];
		isEmptyResult = true;
		enabled = true;
		cleared = false;

		constructor(canvas: HTMLCanvasElement, options: unknown) {
			this.canvas = canvas;
			this.options = options;
			FakeSignaturePad.instances.push(this);
		}

		addEventListener(name: string, callback: (...args: any[]) => void) {
			this.listeners[name] = [...(this.listeners[name] ?? []), callback];
		}

		emit(name: string, ...args: any[]) {
			for (const callback of this.listeners[name] ?? []) {
				callback(...args);
			}
		}

		on() {
			this.enabled = true;
		}

		off() {
			this.enabled = false;
		}

		clear() {
			this.data = [];
			this.isEmptyResult = true;
			this.cleared = true;
		}

		toData() {
			return this.data;
		}

		fromData(data: unknown[]) {
			this.data = [...data];
			this.isEmptyResult = data.length === 0;
		}

		isEmpty() {
			return this.isEmptyResult;
		}
	}

	(globalThis as any).__FakeSignaturePad = FakeSignaturePad;
	return { default: FakeSignaturePad };
});

const tab = { id: 'tab-1', label: 'Main', tabOrder: 1 } as FormTab;

let evaluated: ReturnType<typeof vi.fn>;

beforeEach(() => {
	localStorage.clear();
	view.set('build');
	opts.set({ allowHtmlLabels: false, disabledHtmlAttributes: [] } as never);
	mainDefinition.set([]);
	componentInstances.set({});
	evaluated = vi.fn();
	conditionManager.set({ EvaluateFieldValue: evaluated } as never);
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
		scale: vi.fn()
	} as never);
	(globalThis as any).__FakeSignaturePad.instances = [];
});

function componentEvents() {
	return {
		onchange: vi.fn(),
		oninput: vi.fn(),
		onblur: vi.fn(),
		onfocus: vi.fn(),
		onkeyup: vi.fn(),
		onkeydown: vi.fn(),
		oninvalid: vi.fn()
	};
}

function makeField(
	componentName: FormComponentsType,
	options: {
		id?: string;
		label?: string;
		htmlAttributes?: Record<string, any>;
		dataAttributes?: CustomDataAttribute[];
		choiceConfiguration?: any;
		customAttribute?: any;
		defaultValue?: any;
		hidden?: boolean;
		tooltipAttributes?: any;
	} = {}
): Field {
	const id = options.id ?? `${componentName.replace(/\s+/g, '-').toLowerCase()}-1`;
	return {
		componentName,
		htmlAttributes: { id, name: id, ...options.htmlAttributes },
		labelAttributes: { label: options.label ?? componentName },
		dataAttributes: options.dataAttributes ?? [],
		choiceConfiguration: options.choiceConfiguration,
		customAttribute: options.customAttribute,
		defaultValue: options.defaultValue,
		hidden: options.hidden,
		tooltipAttributes: options.tooltipAttributes
	} as Field;
}

function makeOptions(componentName: FormComponentsType, extra: Record<string, unknown> = {}) {
	return { componentName, ...extra } as ComponentOptions;
}

function renderField(
	component: any,
	field: Field,
	componentOptions = makeOptions(field.componentName),
	withTab = true
) {
	return render(component, {
		props: withTab ? { field, componentOptions, tab } : { field, componentOptions }
	});
}

const dataAttributes: CustomDataAttribute[] = [
	{ label: 'Test ID', name: 'testid', value: 'abc' },
	{ label: 'Count', name: 'count', value: 3 },
	{ label: 'Flag', name: 'flag', value: true },
	{ label: 'JSON', name: 'json', value: { a: 1 } }
];

const simpleInputs: Array<{
	name: FormComponentsType;
	component: any;
	selector: string;
	type: string;
	value: string;
	next: string;
	numeric?: boolean;
	keyEvents?: boolean;
}> = [
	{ name: 'Text', component: Text, selector: 'input', type: 'text', value: 'hello', next: 'world' },
	{
		name: 'Text Area',
		component: TextArea,
		selector: 'textarea',
		type: '',
		value: 'line one',
		next: 'line two'
	},
	{
		name: 'Number',
		component: NumberField,
		selector: 'input',
		type: 'number',
		value: '5',
		next: '7',
		numeric: true
	},
	{
		name: 'Password',
		component: Password,
		selector: 'input',
		type: 'password',
		value: 'secret',
		next: 'changed'
	},
	{
		name: 'Date',
		component: DateField,
		selector: 'input',
		type: 'date',
		value: '2026-12-22',
		next: '2026-12-23'
	},
	{
		name: 'DateTime',
		component: DateTime,
		selector: 'input',
		type: 'datetime-local',
		value: '2026-12-22T10:30',
		next: '2026-12-23T11:45'
	},
	{
		name: 'Month',
		component: Month,
		selector: 'input',
		type: 'month',
		value: '2026-12',
		next: '2027-01'
	},
	{
		name: 'Week',
		component: Week,
		selector: 'input',
		type: 'week',
		value: '2026-W52',
		next: '2027-W01'
	},
	{
		name: 'Time',
		component: Time,
		selector: 'input',
		type: 'time',
		value: '10:30',
		next: '14:15'
	},
	{
		name: 'Color',
		component: Color,
		selector: 'input',
		type: 'color',
		value: '#ff0000',
		next: '#00ff00'
	},
	{
		name: 'Range',
		component: Range,
		selector: 'input',
		type: 'range',
		value: '5',
		next: '7',
		numeric: true,
		keyEvents: false
	}
];

describe.each(simpleInputs)('$name field', ({ name, component, selector, type, value, next, numeric, keyEvents }) => {
	it('renders attributes, updates the field value, runs events, and calls conditions', async () => {
		const events = componentEvents();
		const field = makeField(name, {
			htmlAttributes: {
				value,
				required: true,
				placeholder: 'Enter a value',
				class: 'custom-field'
			},
			dataAttributes
		});
		const { container } = renderField(component, field, makeOptions(name, { events }));
		const input = container.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;

		expect(input).toBeTruthy();
		if (type) {
			expect(input.getAttribute('type')).toBe(type);
		}
		expect(input.id).toBe(field.htmlAttributes.id);
		expect(input.getAttribute('name')).toBe(field.htmlAttributes.name);
		expect(input.hasAttribute('required')).toBe(true);
		expect(input.getAttribute('placeholder')).toBe('Enter a value');
		expect(input.className).toContain('custom-field');
		expect(input.getAttribute('data-testid')).toBe('abc');
		expect(input.getAttribute('data-count')).toBe('3');
		expect(input.getAttribute('data-json')).toBe('{"a":1}');
		expect(input.hasAttribute('data-flag')).toBe(true);

		await fireEvent.input(input, { target: { value: next } });
		await tick();
		if (numeric) {
			expect(Number(field.htmlAttributes.value)).toBe(Number(next));
		} else {
			expect(field.htmlAttributes.value).toBe(next);
		}

		await fireEvent.change(input);
		expect(events.onchange).toHaveBeenCalled();
		await fireEvent.input(input, { target: { value: next } });
		expect(events.oninput).toHaveBeenCalled();
		await fireEvent.focus(input);
		expect(events.onfocus).toHaveBeenCalled();
		await fireEvent.blur(input);
		expect(events.onblur).toHaveBeenCalled();
		expect(evaluated.mock.calls.some((call) => call[1] === field)).toBe(true);

		if (keyEvents !== false) {
			await fireEvent.keyUp(input, { key: 'a' });
			expect(events.onkeyup).toHaveBeenCalled();
			await fireEvent.keyDown(input, { key: 'a' });
			expect(events.onkeydown).toHaveBeenCalled();
			await fireEvent.invalid(input);
			expect(events.oninvalid).toHaveBeenCalled();
		}
	});
});

describe('labels, tooltips, options, and hidden fields', () => {
	it('renders labels, tooltips, and plain or HTML labels', async () => {
		const plain = makeField('Text', {
			label: 'Plain label',
			htmlAttributes: { value: 'x' },
			tooltipAttributes: { text: 'Help text', position: 'up', size: 'small' }
		});
		const rendered = renderField(Text, plain);
		const label = rendered.container.querySelector('label') as HTMLLabelElement;
		expect(label.textContent).toBe('Plain label');
		expect(label.htmlFor).toBe(plain.htmlAttributes.id);
		expect(label.classList.contains('required')).toBe(false);
		const tooltip = rendered.container.querySelector('.tooltip') as HTMLElement;
		expect(tooltip.getAttribute('aria-label')).toBe('Help text');
		expect(tooltip.getAttribute('data-balloon-pos')).toBe('up');
		expect(tooltip.getAttribute('data-balloon-length')).toBe('small');
		rendered.unmount();

		opts.set({ allowHtmlLabels: true, disabledHtmlAttributes: [] } as never);
		const htmlField = makeField('Text', {
			label: '<strong>HTML Label</strong>',
			htmlAttributes: { value: 'x', required: true }
		});
		const htmlRendered = renderField(Text, htmlField);
		const htmlLabel = htmlRendered.container.querySelector('label') as HTMLLabelElement;
		expect(htmlLabel.innerHTML).toContain('<strong>HTML Label</strong>');
		expect(htmlLabel.classList.contains('required')).toBe(true);
	});

	it('does not render a field when hidden is true', () => {
		const field = makeField('Text', { hidden: true });
		const { container } = renderField(Text, field);
		expect(container.querySelector('input')).toBeNull();
		expect(container.textContent).toBe('');
	});

	it('passes data attributes and component options through to Button and Link', async () => {
		const clickButton = vi.fn();
		const button = makeField('Button', {
			label: 'Send',
			htmlAttributes: { type: 'submit', class: 'send-button' },
			dataAttributes
		});
		const buttonRender = renderField(
			Button,
			button,
			makeOptions('Button', { events: { onclick: clickButton } }),
			false
		);
		const element = buttonRender.container.querySelector('button') as HTMLButtonElement;
		expect(element.type).toBe('submit');
		expect(element.textContent).toBe('Send');
		expect(element.className).toContain('send-button');
		expect(element.getAttribute('data-testid')).toBe('abc');
		await fireEvent.click(element);
		expect(clickButton).toHaveBeenCalled();
		buttonRender.unmount();

		const clickLink = vi.fn();
		const link = makeField('Link', {
			htmlAttributes: { href: 'https://example.com', name: 'Example' },
			dataAttributes: [
				{ label: 'Target', name: 'target', value: '_blank' },
				{ label: 'Test ID', name: 'testid', value: 'link' }
			]
		});
		const linkRender = renderField(Link, link, makeOptions('Link', { events: { onclick: clickLink } }));
		const anchor = linkRender.container.querySelector('a') as HTMLAnchorElement;
		expect(anchor.getAttribute('href')).toBe('https://example.com');
		expect(anchor.getAttribute('target')).toBe('_blank');
		expect(anchor.textContent).toBe('Example');
		expect(anchor.getAttribute('data-testid')).toBe('link');
		await fireEvent.click(anchor);
		expect(clickLink).toHaveBeenCalled();
	});
});

describe('Select field', () => {
	const choices = [
		{ label: 'One', value: 'one' },
		{ label: 'Two', value: 'two' }
	];

	it('supports single select, initial blank choice, validation, and condition changes', async () => {
		const events = componentEvents();
		const field = makeField('Select', {
			htmlAttributes: { value: '', required: true, multiple: false },
			choiceConfiguration: { initialBlankChoice: true, choices }
		});
		const { container } = renderField(Select, field, makeOptions('Select', { events }));
		const select = container.querySelector('select') as HTMLSelectElement;

		expect(select.multiple).toBe(false);
		expect(select.options).toHaveLength(3);
		expect(select.options[0].value).toBe('');
		expect(select.options[1].textContent).toBe('One');
		expect(select.options[2].textContent).toBe('Two');

		const validationField = makeField('Select', {
			htmlAttributes: { value: '', required: true },
			choiceConfiguration: { choices }
		});
		const validationRender = renderField(Select, validationField);
		expect(validationRender.component.validateUserInput()).toBeTruthy();
		validationField.htmlAttributes.value = 'one';
		expect(validationRender.component.validateUserInput()).toBeUndefined();
		validationRender.unmount();

		await fireEvent.change(select, { target: { value: 'two' } });
		await tick();
		expect(field.htmlAttributes.value).toBe('two');
		expect(
			evaluated.mock.calls.some(
				(call) => call[1]?.htmlAttributes?.id === field.htmlAttributes.id
			)
		).toBe(true);
		expect(events.onchange).toHaveBeenCalled();
	});

	it('supports multiple select values and option filtering', async () => {
		const events = componentEvents();
		const field = makeField('Select', {
			htmlAttributes: { value: ['one'], multiple: true },
			choiceConfiguration: {
				choices: [...choices, { label: '', value: 'hidden' }]
			}
		});
		const { container } = renderField(Select, field, makeOptions('Select', { events }));
		const select = container.querySelector('select') as HTMLSelectElement;

		expect(select.multiple).toBe(true);
		expect(select.options).toHaveLength(2);
		select.options[0].selected = true;
		select.options[1].selected = true;
		await fireEvent.change(select);
		await tick();
		expect(field.htmlAttributes.value).toEqual(['one', 'two']);
		expect(events.onchange).toHaveBeenCalled();
	});
});

describe('Checkbox Group field', () => {
	it('renders choices, tracks values, validates, resets other, and handles inline choices', async () => {
		const events = componentEvents();
		const field = makeField('Checkbox Group', {
			htmlAttributes: { value: [], required: true },
			choiceConfiguration: {
				inline: true,
				enableOther: true,
				choices: [
					{ label: 'Alpha', value: 'a' },
					{ label: 'Beta', value: 'b' }
				]
			}
		});
		const { container, component } = renderField(
			CheckboxGroup,
			field,
			makeOptions('Checkbox Group', { events })
		);

		expect(container.querySelector('input[type="checkbox"]')).toBeTruthy();
		expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(3);
		expect(container.querySelector('.pretty')).toBeTruthy();
		expect(component.validateUserInput()).toBeTruthy();

		const optionA = container.querySelector(`#${field.htmlAttributes.id}-a`) as HTMLInputElement;
		const optionB = container.querySelector(`#${field.htmlAttributes.id}-b`) as HTMLInputElement;
		await fireEvent.click(optionA);
		await tick();
		expect(field.htmlAttributes.value).toContain('a');
		expect(component.customGetUserData()).toEqual(['a']);
		expect(events.onchange).toHaveBeenCalled();
		expect(evaluated).toHaveBeenCalled();

		await fireEvent.click(optionB);
		await tick();
		expect(field.htmlAttributes.value).toEqual(['a', 'b']);
		expect(component.customGetUserData()).toEqual(['a', 'b']);
		expect(component.validateUserInput()).toBeUndefined();

		const otherBox = container.querySelector(
			`#${field.htmlAttributes.id}-other`
		) as HTMLInputElement;
		await fireEvent.click(otherBox);
		await tick();
		const otherInput = container.querySelector('input.other-val') as HTMLInputElement;
		expect(otherInput).toBeTruthy();
		await fireEvent.input(otherInput, { target: { value: 'Custom choice' } });
		await tick();
		expect(component.customGetUserData()).toEqual(['a', 'b', 'Custom choice']);

		component.customReset();
		await tick();
		expect(container.querySelector('input.other-val')).toBeNull();
		expect(component.customGetUserData()).toEqual(['a', 'b']);
	});
});

describe('Radio Group field', () => {
	it('selects a radio option, validates, and calls conditions', async () => {
		const events = componentEvents();
		const field = makeField('Radio Group', {
			htmlAttributes: { value: '', required: true },
			choiceConfiguration: {
				inline: true,
				choices: [
					{ label: 'Alpha', value: 'a' },
					{ label: 'Beta', value: 'b' }
				]
			}
		});
		const { container, component } = renderField(
			RadioGroup,
			field,
			makeOptions('Radio Group', { events })
		);

		expect(container.querySelectorAll('input[type="radio"]')).toHaveLength(2);
		expect(component.validateUserInput()).toBeTruthy();

		const optionB = container.querySelector(`#${field.htmlAttributes.id}-b`) as HTMLInputElement;
		await fireEvent.click(optionB);
		await tick();
		expect(field.htmlAttributes.value).toBe('b');
		expect(component.customGetUserData()).toBe('b');
		expect(component.validateUserInput()).toBeUndefined();
		expect(evaluated).toHaveBeenCalled();
		expect(events.onchange).toHaveBeenCalled();
	});

	it('supports an existing and newly entered Other value', async () => {
		const field = makeField('Radio Group', {
			htmlAttributes: { value: 'custom-value', required: true },
			choiceConfiguration: {
				enableOther: true,
				choices: [
					{ label: 'Alpha', value: 'a' },
					{ label: 'Beta', value: 'b' }
				]
			}
		});
		const { container, component } = renderField(RadioGroup, field);
		await waitFor(() => {
			expect(container.querySelector('input.other-val')).toBeTruthy();
		});
		expect(component.customGetUserData()).toBe('custom-value');

		const otherInput = container.querySelector('input.other-val') as HTMLInputElement;
		await fireEvent.input(otherInput, { target: { value: 'Updated other' } });
		await tick();
		expect(component.customGetUserData()).toBe('Updated other');
	});
});

describe('AutoComplete field', () => {
	it('renders Svelecte with choices and every field option', async () => {
		const events = componentEvents();
		const field = makeField('AutoComplete', {
			htmlAttributes: { value: 'one', required: true, multiple: true, max: 2 },
			choiceConfiguration: {
				enableOther: true,
				choices: [
					{ label: 'One', value: 'one' },
					{ label: 'Two', value: 'two' }
				]
			}
		});
		const { container, component } = renderField(
			AutoComplete,
			field,
			makeOptions('AutoComplete', { events })
		);
		const select = container.querySelector('select') as HTMLSelectElement;
		expect(select).toBeTruthy();
		expect(select.multiple).toBe(true);
		expect(select.required).toBe(true);
		expect(select.id).toBe(field.htmlAttributes.id);
		expect(select.name).toBe(field.htmlAttributes.name);
		expect(select.getAttribute('data-svelecte')).toBe('true');
		expect(select.getAttribute('data-creatable')).toBe('true');
		expect(select.getAttribute('data-max')).toBe('2');
		expect(select.getAttribute('data-label-field')).toBe('label');
		expect(select.getAttribute('data-value-field')).toBe('value');
		expect(select.querySelectorAll('option')).toHaveLength(2);

		select.options[0].selected = true;
		select.options[1].selected = true;
		await fireEvent.change(select);
		await tick();
		expect(field.htmlAttributes.value).toEqual(['one', 'two']);
		expect(evaluated).toHaveBeenCalled();

		field.htmlAttributes.required = true;
		field.htmlAttributes.value = '';
		expect(component.validateUserInput()).toBeTruthy();
		field.htmlAttributes.value = 'one';
		expect(component.validateUserInput()).toBeUndefined();
	});
});

describe('Matrix field', () => {
	function matrixField(value: Record<string, string> = {}) {
		return makeField('Matrix', {
			htmlAttributes: { value, required: true },
			customAttribute: {
				columns: {
					choices: [
						{ label: 'Column A', value: 'colA' },
						{ label: 'Column B', value: 'colB' }
					]
				},
				rows: {
					choices: [
						{ label: 'Row 1', value: 'row1' },
						{ label: 'Row 2', value: 'row2' }
					]
				}
			}
		});
	}

	it('renders rows and columns, stores radio selections, validates, and reports filled state', async () => {
		const field = matrixField({});
		const { container, component } = renderField(Matrix, field, makeOptions('Matrix'), false);

		expect(container.querySelectorAll('.column-header')).toHaveLength(2);
		expect(container.querySelectorAll('.row-header')).toHaveLength(2);
		const radios = container.querySelectorAll('input[type="radio"]');
		expect(radios).toHaveLength(4);
		expect(component.isEmpty()).toBe(true);
		expect(component.validateUserInput().errors).toHaveLength(2);

		await fireEvent.click(radios[1]);
		await tick();
		expect(field.htmlAttributes.value).toEqual({ row1: 'colB' });
		expect(component.isFilled()).toBe(true);
		expect(component.isEmpty()).toBe(false);
		expect(evaluated).toHaveBeenCalled();
		expect(component.validateUserInput().errors).toHaveLength(1);

		await fireEvent.click(radios[3]);
		await tick();
		expect(field.htmlAttributes.value).toEqual({ row1: 'colB', row2: 'colB' });
		expect(component.validateUserInput().errors).toHaveLength(0);
	});

	it('reloads existing values into checked radios', async () => {
		const field = matrixField({ row1: 'colA' });
		const { container, component } = renderField(Matrix, field, makeOptions('Matrix'), false);
		const radios = container.querySelectorAll('input[type="radio"]') as NodeListOf<HTMLInputElement>;
		expect(radios[0].checked).toBe(true);
		expect(radios[1].checked).toBe(false);
		await waitFor(() => {
			expect(component.isFilled()).toBe(true);
		});
	});
});

describe('Stars field', () => {
	it('uses every star option, loads existing score, validates, changes conditions, and clears', async () => {
		const field = makeField('Stars', {
			htmlAttributes: { value: 3, required: true },
			dataAttributes: [
				{ label: 'Star Count', name: 'countStars', value: 5 },
				{ label: 'Show Score', name: 'showScore', value: true },
				{ label: 'Size', name: 'size', value: 24 },
				{ label: 'Fill Color', name: 'fillColor', value: '#ffcc00' },
				{ label: 'Stroke Color', name: 'strokeColor', value: '#333333' },
				{ label: 'Rating Style', name: 'ratingStep', value: '1' }
			]
		});
		const { container, component, unmount } = renderField(Stars, field);
		expect(container.querySelectorAll('.stars > *')).toHaveLength(5);
		expect(container.querySelector('.show-score')?.textContent).toContain('60.00%');
		const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
		expect(slider.min).toBe('0');
		expect(slider.max).toBe('5');
		expect(slider.step).toBe('1');
		expect(slider.disabled).toBe(false);
		expect(component.customGetUserData()).toBe(3);
		expect(component.validateUserInput()).toBeUndefined();
		expect(field.htmlAttributes.value).toBe(3);

		slider.value = '4';
		await fireEvent.input(slider);
		await tick();
		expect(component.customGetUserData()).toBe(4);
		await fireEvent.change(slider);
		await tick();
		expect(field.htmlAttributes.value).toBe(4);
		expect(evaluated).toHaveBeenCalled();

		component.customClear();
		await tick();
		expect(component.customGetUserData()).toBe(0);
		expect(field.htmlAttributes.value).toBe(0);
		expect(component.validateUserInput()).toBeTruthy();
		unmount();

		const optionsField = makeField('Stars', {
			htmlAttributes: { value: 2, required: true, readonly: true },
			dataAttributes: [
				{ label: 'Star Count', name: 'countStars', value: 3 },
				{ label: 'Show Score', name: 'showScore', value: false },
				{ label: 'Rating Style', name: 'ratingStep', value: '0.5' }
			]
		});
		const optionsRender = renderField(Stars, optionsField);
		expect(optionsRender.container.querySelectorAll('.stars > *')).toHaveLength(3);
		expect(optionsRender.container.querySelector('.show-score')).toBeNull();
		expect(
			(optionsRender.container.querySelector('input[type="range"]') as HTMLInputElement).disabled
		).toBe(true);
	});
});

describe('File Upload field', () => {
	it('serializes uploaded files as base64 and clears the input', async () => {
		const events = componentEvents();
		const field = makeField('File Upload', {
			htmlAttributes: { multiple: true, accept: '.txt' },
			dataAttributes
		});
		const { container, component } = renderField(
			FileUpload,
			field,
			makeOptions('File Upload', { events })
		);
		const input = container.querySelector('input[type="file"]') as HTMLInputElement;
		expect(input.multiple).toBe(true);
		expect(input.getAttribute('accept')).toBe('.txt');
		expect(input.getAttribute('data-testid')).toBe('abc');

		const file = new File(['hello'], 'hello.txt', { type: 'text/plain' });
		Object.defineProperty(input, 'files', {
			value: [file],
			writable: true,
			configurable: true
		});
		await fireEvent.change(input);
		await waitFor(async () => {
			expect(await component.customGetUserData()).toHaveLength(1);
		});
		const uploaded = await component.customGetUserData();
		expect(uploaded[0]).toMatchObject({
			name: 'hello.txt',
			size: 5,
			type: 'text/plain',
			base64: 'aGVsbG8='
		});
		expect(evaluated).toHaveBeenCalled();
		expect(events.onchange).toHaveBeenCalled();

		component.customClear();
		expect(input.value).toBe('');
	});
});

describe('Signature field', () => {
	it('renders controls, validates required signatures, serializes strokes, and clears', async () => {
		const field = makeField('Signature', {
			htmlAttributes: { required: true, disabled: false, style: 'height:150px' },
			dataAttributes: [
				{ label: 'Show Controls', name: 'controls', value: true },
				...dataAttributes
			]
		});
		const { container, component } = renderField(Signature, field, makeOptions('Signature'));
		const canvas = container.querySelector('canvas') as HTMLCanvasElement;
		expect(canvas.id).toBe(field.htmlAttributes.id);
		expect(canvas.getAttribute('name')).toBe(field.htmlAttributes.name);
		expect(canvas.getAttribute('style')).toContain('height: 150px');
		expect(canvas.getAttribute('data-testid')).toBe('abc');
		expect(container.querySelector('button[title="Undo"]')).toBeTruthy();
		expect(container.querySelector('button[title="Clear"]')).toBeTruthy();

		const realInstances = (globalThis as any).__FakeSignaturePad.instances;
		const pad = realInstances[realInstances.length - 1];
		expect(pad).toBeTruthy();
		expect(component.validateUserInput()).toBeTruthy();
		expect(component.isEmpty()).toBe(true);

		pad.data = [{ points: [{ x: 1, y: 2 }] }];
		pad.isEmptyResult = false;
		pad.emit('endStroke');
		await tick();
		expect(component.validateUserInput()).toBeUndefined();
		expect(component.isFilled()).toBe(true);
		expect(component.customUserInputSerialization()).toEqual(pad.data);
		expect(field.htmlAttributes.value).toEqual(pad.data);
		expect(evaluated).toHaveBeenCalled();

		component.customClear();
		await tick();
		expect(component.isEmpty()).toBe(true);
		expect(field.htmlAttributes.value).toBeNull();
		expect(pad.cleared).toBe(true);
	});

	it('hides controls unless the option is enabled', () => {
		const field = makeField('Signature', {
			htmlAttributes: { required: false },
			dataAttributes: [{ label: 'Show Controls', name: 'controls', value: false }]
		});
		const { container } = renderField(Signature, field);
		expect(container.querySelector('button[title="Clear"]')).toBeNull();
	});
});

describe('RichText field', () => {
	it('syncs editor value, serializes safely, validates, and passes editor options', async () => {
		const field = makeField('RichText', {
			htmlAttributes: { id: 'rich-1', name: 'rich-1', value: 'Hello world', required: true }
		});
		const componentOptions = makeOptions('RichText', {
			customAttribute: {
				conf: { branding: false },
				scriptSrc: 'https://example.com/tinymce.min.js'
			}
		});
		const { container, component } = renderField(RichText, field, componentOptions);
		const editor = container.querySelector('[data-editor="tinymce"]') as HTMLTextAreaElement;
		expect(editor).toBeTruthy();
		expect(editor.id).toBe('rich-1');
		expect(editor.value).toBe('Hello world');
		expect(editor.getAttribute('data-script-src')).toBe('https://example.com/tinymce.min.js');
		expect(editor.getAttribute('data-conf')).toBe('{"branding":false}');
		expect(component.customUserInputSerialization()).toBe('Hello%20world');
		expect(component.validateUserInput()).toBeUndefined();

		await fireEvent.input(editor, { target: { value: 'Updated text' } });
		await tick();
		expect(field.htmlAttributes.value).toBe('Updated text');
		expect(component.customUserInputSerialization()).toBe('Updated%20text');

		await fireEvent.input(editor, { target: { value: '' } });
		await tick();
		expect(component.validateUserInput()).toBeTruthy();
	});

	it('uses the default TinyMCE script source when none is provided', () => {
		const field = makeField('RichText', {
			htmlAttributes: { id: 'rich-2', name: 'rich-2', value: '' }
		});
		const { container } = renderField(
			RichText,
			field,
			makeOptions('RichText', { customAttribute: {} })
		);
		const editor = container.querySelector('[data-editor="tinymce"]') as HTMLTextAreaElement;
		expect(editor.getAttribute('data-script-src')).toBe(
			'https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.2.0/tinymce.min.js'
		);
	});
});

describe('layout and media fields', () => {
	it('renders Header with each heading flavor', () => {
		const field = makeField('Header', {
			label: 'Section title',
			htmlAttributes: { class: 'heading' },
			dataAttributes: [{ label: 'Flavor', name: 'flavor', value: 'h3' }]
		});
		const { container, unmount } = renderField(Header, field);
		const heading = container.querySelector('h3') as HTMLHeadingElement;
		expect(heading).toBeTruthy();
		expect(heading.textContent).toBe('Section title');
		expect(heading.className).toContain('heading');
		unmount();

		const defaultRender = renderField(
			Header,
			makeField('Header', { label: 'Default title', dataAttributes: [] })
		);
		expect(defaultRender.container.querySelector('h1')?.textContent).toBe('Default title');
	});

	it('renders Paragraph in build and preview modes with contenteditable states', async () => {
		const field = makeField('Paragraph', {
			htmlAttributes: { value: '<p>Original</p>' },
			label: 'Paragraph'
		});
		const rendered = renderField(Paragraph, field);
		const editor = rendered.container.querySelector('div[contenteditable]') as HTMLDivElement;
		expect(editor.getAttribute('contenteditable')).toBe('true');
		expect(editor.classList.contains('edit')).toBe(true);
		expect(editor.innerHTML).toBe('<p>Original</p>');

		editor.innerHTML = '<p>Changed</p>';
		await fireEvent.input(editor);
		await tick();
		expect(field.htmlAttributes.value).toBe('<p>Changed</p>');
		rendered.unmount();

		view.set('preview');
		const preview = renderField(Paragraph, field);
		const previewEditor = preview.container.querySelector(
			'div[contenteditable]'
		) as HTMLDivElement;
		expect(previewEditor.getAttribute('contenteditable')).toBe('false');
		expect(previewEditor.classList.contains('edit')).toBe(false);
	});

	it('renders Divider sizes and custom sizes', async () => {
		const field = makeField('Divider', {
			dataAttributes: [{ label: 'Size', name: 'size', value: '30' }]
		});
		const { container, unmount } = renderField(Divider, field);
		expect((container.querySelector('div[style]') as HTMLDivElement).style.height).toBe('30px');
		unmount();

		const customRender = renderField(
			Divider,
			makeField('Divider', {
				dataAttributes: [
					{ label: 'Size', name: 'size', value: '30' },
					{ label: 'Custom Size', name: 'customSize', value: 45 }
				]
			})
		);
		expect(
			(customRender.container.querySelector('div[style]') as HTMLDivElement).style.height
		).toBe('45px');
	});

	it('renders Hidden as a text field in build and hidden input in preview', async () => {
		const events = componentEvents();
		const field = makeField('Hidden', {
			htmlAttributes: { value: 'hidden value' }
		});
		const rendered = renderField(Hidden, field, makeOptions('Hidden', { events }), false);
		let input = rendered.container.querySelector('input') as HTMLInputElement;
		expect(input.getAttribute('type')).toBe('text');
		expect(input.value).toBe('hidden value');
		await fireEvent.input(input, { target: { value: 'updated' } });
		await fireEvent.change(input);
		await tick();
		expect(field.htmlAttributes.value).toBe('updated');
		expect(evaluated).toHaveBeenCalled();
		rendered.unmount();

		view.set('preview');
		const preview = renderField(Hidden, field, makeOptions('Hidden', { events }), false);
		input = preview.container.querySelector('input') as HTMLInputElement;
		expect(input.getAttribute('type')).toBe('hidden');
		expect(input.value).toBe('updated');
	});

	it('renders Link, Picture, Canvas, Audio, and Video with their attributes and events', async () => {
		const audioEvents = {
			onabort: vi.fn(),
			oncanplay: vi.fn(),
			onpause: vi.fn(),
			onplay: vi.fn(),
			onended: vi.fn(),
			onendedCallback: vi.fn()
		};
		const audio = makeField('Audio', {
			htmlAttributes: { src: '/sound.mp3', controls: true },
			dataAttributes
		});
		const audioRender = renderField(Audio, audio, makeOptions('Audio', { events: audioEvents }));
		const audioEl = audioRender.container.querySelector('audio') as HTMLAudioElement;
		expect(audioEl).toBeTruthy();
		expect(audioEl.getAttribute('src')).toBe('/sound.mp3');
		expect(audioEl.controls).toBe(true);
		expect(audioEl.getAttribute('data-testid')).toBe('abc');
		for (const eventName of ['abort', 'canplay', 'pause', 'play', 'ended']) {
			await fireEvent(audioEl, new Event(eventName));
		}
		expect(audioEvents.onabort).toHaveBeenCalled();
		expect(audioEvents.oncanplay).toHaveBeenCalled();
		expect(audioEvents.onpause).toHaveBeenCalled();
		expect(audioEvents.onplay).toHaveBeenCalled();
		expect(audioEvents.onended).toHaveBeenCalled();
		audioRender.unmount();

		const videoEvents = {
			onloadedmetadata: vi.fn(),
			onplay: vi.fn(),
			onwaiting: vi.fn()
		};
		const video = makeField('Video', {
			htmlAttributes: {
				src: '/movie.mp4',
				poster: '/poster.jpg',
				width: 640,
				height: 360
			},
			dataAttributes: [{ label: 'Test ID', name: 'testid', value: 'video' }]
		});
		const videoRender = renderField(Video, video, makeOptions('Video', { events: videoEvents }));
		const videoEl = videoRender.container.querySelector('video') as HTMLVideoElement;
		expect(videoEl.controls).toBe(true);
		expect(videoEl.getAttribute('src')).toBe('/movie.mp4');
		expect(videoEl.getAttribute('poster')).toBe('/poster.jpg');
		expect(videoEl.getAttribute('width')).toBe('640');
		expect(videoEl.getAttribute('height')).toBe('360');
		expect(videoEl.getAttribute('data-testid')).toBe('video');
		for (const eventName of ['loadedmetadata', 'play', 'waiting']) {
			await fireEvent(videoEl, new Event(eventName));
		}
		expect(videoEvents.onloadedmetadata).toHaveBeenCalled();
		expect(videoEvents.onplay).toHaveBeenCalled();
		expect(videoEvents.onwaiting).toHaveBeenCalled();
		videoRender.unmount();

		const picture = makeField('Picture', {
			htmlAttributes: { srcset: '/a.png 1x, /b.png 2x', media: '(min-width: 800px)' },
			dataAttributes
		});
		const pictureRender = renderField(Picture, picture);
		const source = pictureRender.container.querySelector('source') as HTMLSourceElement;
		const img = pictureRender.container.querySelector('img') as HTMLImageElement;
		expect(source.getAttribute('srcset')).toBe('/a.png 1x, /b.png 2x');
		expect(source.getAttribute('media')).toBe('(min-width: 800px)');
		expect(img.getAttribute('srcset')).toBe('/a.png 1x, /b.png 2x');
		expect(img.getAttribute('alt')).toBe('');
		expect(pictureRender.container.querySelector('picture')?.getAttribute('data-testid')).toBe(
			'abc'
		);
		pictureRender.unmount();

		const canvas = makeField('Canvas', {
			htmlAttributes: { height: '200' },
			dataAttributes
		});
		const canvasRender = renderField(Canvas, canvas);
		const canvasEl = canvasRender.container.querySelector('canvas') as HTMLCanvasElement;
		expect(canvasEl.getAttribute('height')).toBe('200');
		expect(canvasEl.getAttribute('data-testid')).toBe('abc');
	});

	it('renders Progress and Meter values and bounds', () => {
		const progress = makeField('Progress', {
			htmlAttributes: { value: 40, max: 100 },
			dataAttributes
		});
		const progressRender = renderField(Progress, progress);
		const progressEl = progressRender.container.querySelector(
			'progress'
		) as HTMLProgressElement;
		expect(progressEl.value).toBe(40);
		expect(progressEl.max).toBe(100);
		expect(progressEl.getAttribute('data-testid')).toBe('abc');
		progressRender.unmount();

		const meter = makeField('Meter', {
			htmlAttributes: { value: 6, min: 0, max: 10, low: 3, high: 7, optimum: 5 },
			dataAttributes
		});
		const meterRender = renderField(Meter, meter);
		const meterEl = meterRender.container.querySelector('meter') as HTMLMeterElement;
		expect(meterEl.value).toBe(6);
		expect(meterEl.min).toBe(0);
		expect(meterEl.max).toBe(10);
		expect(meterEl.low).toBe(3);
		expect(meterEl.high).toBe(7);
		expect(meterEl.optimum).toBe(5);
		expect(meterEl.getAttribute('data-testid')).toBe('abc');
	});
});

describe('serialization for every field component', () => {
	it('serializes live mounted RichText, Signature, and Stars values through RenderManager', async () => {
		const richField = makeField('RichText', {
			htmlAttributes: { value: '<p>Hello</p>' }
		});
		const signatureField = makeField('Signature', {
			htmlAttributes: { value: 'data:image/png;base64,stored' }
		});
		const starsField = makeField('Stars', {
			htmlAttributes: { value: 4 },
			dataAttributes: [{ label: 'Star Count', name: 'countStars', value: 5 }]
		});
		mainDefinition.set([
			{
				tab,
				rows: [{ rowID: 1, fields: [richField, signatureField, starsField] }]
			}
		]);
		const rich = renderField(RichText, richField);
		const signature = renderField(Signature, signatureField);
		const stars = renderField(Stars, starsField);
		componentInstances.set({
			[richField.htmlAttributes.id as string]: rich.component,
			[signatureField.htmlAttributes.id as string]: signature.component,
			[starsField.htmlAttributes.id as string]: stars.component
		} as never);

		const serialized = JSON.parse(await RenderManager.serialize());
		expect(serialized).toEqual([
			{
				name: richField.htmlAttributes.name,
				componentName: 'RichText',
				value: '<p>Hello</p>'
			},
			{
				name: signatureField.htmlAttributes.name,
				componentName: 'Signature',
				value: 'data:image/png;base64,stored'
			},
			{
				name: starsField.htmlAttributes.name,
				componentName: 'Stars',
				value: 4
			}
		]);
	});

	it('serializes the current value from every non-table form field', async () => {
		const names = FormComponents.filter((name) => name !== 'Table');
		const fields = names.map((name, index) =>
			makeField(name, {
				id: `serialize-${index}`,
				htmlAttributes: { name: `field-${index}`, value: `value-${index}` }
			})
		);
		mainDefinition.set([
			{
				tab: { id: 'tab-1', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields }]
			}
		]);
		componentInstances.set(
			Object.fromEntries(
				fields.map((field) => [
					field.htmlAttributes.id as string,
					{ $set: vi.fn() }
				])
			) as never
		);

		const serialized = JSON.parse(await RenderManager.serialize());
		expect(serialized).toHaveLength(names.length);
		for (const [index, name] of names.entries()) {
			expect(serialized[index]).toEqual({
				name: `field-${index}`,
				componentName: name,
				value: `value-${index}`
			});
		}
	});
});
