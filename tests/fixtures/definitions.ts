import {
	ConditionActionOption,
	ConditionMatchOn,
	FormComponents,
	TermOperator
} from '#lib/Utils/types';
import type {
	BuilderOptions,
	Condition,
	Field,
	FormComponentsType,
	FormDefinition
} from '#lib/Utils/types';

export const allComponentNames = [...FormComponents] as FormComponentsType[];

const choices = [
	{ label: 'One', value: 'one' },
	{ label: 'Two', value: 'two' }
];

type FieldOptions = Omit<Partial<Field>, 'componentName' | 'htmlAttributes' | 'labelAttributes'> & {
	label?: string;
	htmlAttributes?: Record<string, unknown>;
};

function makeField(
	componentName: FormComponentsType,
	id: string,
	options: FieldOptions = {}
): Field {
	const { label = componentName, htmlAttributes = {}, ...rest } = options;
	return {
		componentName,
		htmlAttributes: { id, name: id, ...htmlAttributes } as Field['htmlAttributes'],
		labelAttributes: { label },
		...rest
	};
}

export const minimalFormDefinition: FormDefinition[] = [
	{
		tab: {
			id: 'main',
			label: 'Main',
			tabOrder: 1,
			dataAttributes: [{ name: 'tab-custom', value: 'tab-value' }]
		},
		rows: [
			{
				rowID: 1,
				fields: [
					makeField('Text', 'first-name', {
						label: 'First Name',
						htmlAttributes: {
							value: 'Ada',
							placeholder: 'Enter name',
							required: true,
							maxlength: 40
						},
						defaultValue: 'Ada',
						tooltipAttributes: { text: 'Your first name', position: 'up' }
					}),
					makeField('Number', 'age', {
						label: 'Age',
						htmlAttributes: { value: 36, min: 0, max: 120, step: 1 }
					})
				]
			},
			{
				rowID: 2,
				fields: [
					makeField('Text', 'minimal-text', {
						label: 'Minimal'
					})
				]
			}
		]
	}
];

export const allComponentsFormDefinition: FormDefinition[] = [
	{
		tab: { id: 'all-main', label: 'Main', tabOrder: 1 },
		rows: [
			{
				rowID: 1,
				fields: [
					makeField('Button', 'button-1', {
						label: 'Submit',
						htmlAttributes: { value: 'Submit', class: 'primary-button' }
					}),
					makeField('Text', 'text-1', {
						label: 'Text',
						htmlAttributes: {
							value: 'Hello',
							placeholder: 'Type here',
							required: true,
							maxlength: 80
						},
						defaultValue: 'Hello'
					}),
					makeField('RichText', 'richtext-1', {
						label: 'Rich Text',
						htmlAttributes: { value: '<p>Rich text</p>', spellcheck: true, title: 'Rich' },
						customAttribute: { note: 'rich' }
					}),
					makeField('Matrix', 'matrix-1', {
						label: 'Matrix',
						htmlAttributes: { value: { row1: 'col1' }, required: true },
						choiceConfiguration: {
							solidColor: 'primary',
							shape: 'round',
							animation: 'smooth'
						},
						customAttribute: {
							rows: { choices: [{ label: 'Row 1', value: 'row1' }] },
							columns: { choices: [{ label: 'Col 1', value: 'col1' }] }
						}
					})
				]
			},
			{
				rowID: 2,
				fields: [
					makeField('Select', 'select-1', {
						label: 'Select',
						htmlAttributes: { value: 'one', multiple: false, required: true },
						choiceConfiguration: {
							initialBlankChoice: true,
							choices
						}
					}),
					makeField('Number', 'number-1', {
						label: 'Number',
						htmlAttributes: { value: 42, min: 0, max: 100, step: 2, required: true }
					}),
					makeField('Hidden', 'hidden-1', {
						label: 'Hidden',
						htmlAttributes: { value: 'hidden-value' }
					}),
					makeField('Text Area', 'textarea-1', {
						label: 'Text Area',
						htmlAttributes: {
							value: 'line one\nline two',
							rows: 4,
							maxlength: 500,
							required: true
						}
					})
				]
			},
			{
				rowID: 3,
				fields: [
					makeField('Checkbox Group', 'checkbox-group-1', {
						label: 'Checkbox Group',
						htmlAttributes: { value: ['one'], required: true },
						choiceConfiguration: {
							inline: true,
							enableOther: true,
							isSwitch: true,
							checkIcon: true,
							svg: false,
							switchStyle: 'slim',
							shape: 'round',
							fillStyle: 'thick',
							animation: 'smooth',
							solidColor: 'primary',
							choices
						}
					}),
					makeField('Radio Group', 'radio-group-1', {
						label: 'Radio Group',
						htmlAttributes: { value: 'two', required: true },
						choiceConfiguration: { inline: true, enableOther: true, choices }
					}),
					makeField('Date', 'date-1', {
						label: 'Date',
						htmlAttributes: { value: '2026-12-22', required: true }
					}),
					makeField('DateTime', 'datetime-1', {
						label: 'DateTime',
						htmlAttributes: { value: '2026-12-22T10:30' }
					})
				]
			},
			{
				rowID: 4,
				fields: [
					makeField('Month', 'month-1', {
						label: 'Month',
						htmlAttributes: { value: '2026-12' }
					}),
					makeField('Week', 'week-1', {
						label: 'Week',
						htmlAttributes: { value: '2026-W52' }
					}),
					makeField('Time', 'time-1', {
						label: 'Time',
						htmlAttributes: { value: '10:30' }
					}),
					makeField('Password', 'password-1', {
						label: 'Password',
						htmlAttributes: { value: 'secret', required: true }
					}),
					makeField('Color', 'color-1', {
						label: 'Color',
						htmlAttributes: { value: '#112233' }
					})
				]
			},
			{
				rowID: 5,
				fields: [
					makeField('File Upload', 'file-upload-1', {
						label: 'File Upload',
						htmlAttributes: { multiple: true },
						defaultValue: [
							{ name: 'note.txt', size: 2, type: 'text/plain', base64: 'aGk=' }
						]
					}),
					makeField('AutoComplete', 'autocomplete-1', {
						label: 'AutoComplete',
						htmlAttributes: { value: ['one'], multiple: true, max: 2, required: true },
						choiceConfiguration: { enableOther: true, choices }
					})
				]
			}
		]
	},
	{
		tab: { id: 'all-advanced', label: 'Advanced', tabOrder: 2 },
		rows: [
			{
				rowID: 1,
				fields: [
					makeField('Progress', 'progress-1', {
						label: 'Progress',
						htmlAttributes: { value: 40, max: 100 }
					}),
					makeField('Meter', 'meter-1', {
						label: 'Meter',
						htmlAttributes: {
							value: 30,
							min: 0,
							max: 100,
							low: 20,
							high: 80,
							optimum: 60
						}
					}),
					makeField('Audio', 'audio-1', {
						label: 'Audio',
						htmlAttributes: { src: '/media/sample.mp3' }
					}),
					makeField('Video', 'video-1', {
						label: 'Video',
						htmlAttributes: {
							src: '/media/sample.mp4',
							poster: '/media/poster.png',
							width: 640,
							height: 360
						}
					})
				]
			},
			{
				rowID: 2,
				fields: [
					makeField('Range', 'range-1', {
						label: 'Range',
						htmlAttributes: { value: 7, min: 0, max: 10, step: 1 }
					}),
					makeField('Link', 'link-1', {
						label: 'Link',
						htmlAttributes: { href: 'https://example.com' },
						dataAttributes: [{ name: 'target', value: '_blank' }]
					}),
					makeField('Picture', 'picture-1', {
						label: 'Picture',
						htmlAttributes: { srcset: '/images/pic.png 1x', media: '(min-width: 600px)' }
					}),
					makeField('Canvas', 'canvas-1', {
						label: 'Canvas',
						htmlAttributes: { height: '160' }
					})
				]
			},
			{
				rowID: 3,
				fields: [
					makeField('Signature', 'signature-1', {
						label: 'Signature',
						htmlAttributes: { value: 'data:image/png;base64,abc', required: true }
					}),
					makeField('Divider', 'divider-1', {
						label: 'Divider',
						dataAttributes: [{ name: 'size', value: '10' }]
					}),
					makeField('Table', 'table-1', {
						label: 'Table',
						htmlAttributes: { value: [{ name: 'Ada', age: 36 }] },
						defaultValue: [{ name: 'Ada', age: 36 }],
						dataAttributes: [
							{ label: 'Theme', tab: 'Table', name: 'theme', value: 'tabulator.min.css' },
							{ name: 'confirmDeleteColumn', value: true },
							{ name: 'canAddRows', value: true },
							{ name: 'canDeleteRows', value: true },
							{ name: 'canExportCSV', value: true },
							{ name: 'minRequiredRows', value: 1, valueType: 'number' }
						],
						customAttribute: {
							tableOptions: {
								columns: [
									{ title: 'Name', field: 'name', editor: 'input' },
									{ title: 'Age', field: 'age', editor: 'number' }
								],
								instanceOptions: { layout: 'fitColumns' }
							}
						}
					}),
					makeField('Stars', 'stars-1', {
						label: 'Stars',
						htmlAttributes: { value: 4 },
						defaultValue: 4,
						dataAttributes: [
							{ name: 'countStars', value: 5 },
							{ name: 'showScore', value: true },
							{ name: 'ratingStep', value: 1 }
						]
					})
				]
			},
			{
				rowID: 4,
				fields: [
					makeField('Header', 'header-1', {
						label: 'Header',
						dataAttributes: [{ name: 'flavor', value: 'h2' }]
					}),
					makeField('Paragraph', 'paragraph-1', {
						label: '',
						htmlAttributes: { value: '<p>Paragraph content</p>' }
					})
				]
			},
			{
				rowID: 5,
				fields: [
					makeField('Section', 'section-1', {
						label: 'Section',
						dataAttributes: [
							{ name: 'collapsible', value: true },
							{ name: 'collapsed', value: false },
							{ name: 'repeatable', value: false },
							{ name: 'repeatLabel', value: 'Item' },
							{ name: 'maxItems', value: 0 }
						]
					})
				]
			}
		]
	}
];

export const conditionsFormDefinition: FormDefinition[] = [
	{
		tab: { id: 'conditions-main', label: 'Form', tabOrder: 1 },
		rows: [
			{
				rowID: 1,
				fields: [
					makeField('Select', 'status', {
						label: 'Status',
						htmlAttributes: { value: 'show', required: false },
						choiceConfiguration: {
							choices: [
								{ label: 'Show', value: 'show' },
								{ label: 'Hide', value: 'hide' }
							]
						}
					}),
					makeField('Text', 'notes', {
						label: 'Notes',
						htmlAttributes: { value: '' }
					}),
					makeField('Text', 'email', {
						label: 'Email',
						htmlAttributes: { value: '' }
					})
				]
			}
		]
	},
	{
		tab: { id: 'conditions-review', label: 'Review', tabOrder: 2 },
		rows: [
			{
				rowID: 1,
				fields: [
					makeField('Text', 'confirm', {
						label: 'Confirm',
						htmlAttributes: { value: 'yes', required: true }
					})
				]
			}
		]
	}
];

export const conditionFixture: Condition[] = [
	{
		id: 'condition-show-notes',
		priority: 1,
		matchOn: ConditionMatchOn.All,
		terms: [
			{
				id: 'term-status',
				fieldName: 'status',
				termOperator: TermOperator.Equals,
				value: 'show'
			}
		],
		actions: [
			{
				id: 'action-show-notes',
				action: ConditionActionOption.Show,
				objectNames: ['notes']
			}
		]
	},
	{
		id: 'condition-require-email',
		priority: 2,
		matchOn: ConditionMatchOn.Any,
		terms: [
			{
				id: 'term-notes',
				fieldName: 'notes',
				termOperator: TermOperator.IsFilled
			},
			{
				id: 'term-status-not-empty',
				fieldName: 'status',
				termOperator: TermOperator.NotEquals,
				value: ''
			}
		],
		actions: [
			{
				id: 'action-require-email',
				action: ConditionActionOption.Require,
				objectNames: ['email']
			}
		]
	},
	{
		id: 'condition-message',
		priority: 3,
		matchOn: ConditionMatchOn.All,
		terms: [
			{
				id: 'term-notes-contains',
				fieldName: 'notes',
				termOperator: TermOperator.Contains,
				value: 'urgent'
			}
		],
		actions: [
			{
				id: 'action-message',
				action: ConditionActionOption.ShowMessage,
				objectNames: ['message-1'],
				message: {
					text: 'Urgent note',
					type: 'warning',
					duration: 1000
				}
			}
		]
	}
];

export function cloneFixture<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

export function createComponentOptions(): NonNullable<BuilderOptions['componentOptions']> {
	return allComponentNames.map((componentName) => ({
		componentName,
		customImport: Promise.resolve({ default: {} }),
		htmlAttributes: {},
		dataAttributes: []
	}));
}
