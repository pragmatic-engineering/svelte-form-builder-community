import { describe, expect, it, vi } from 'vitest';
import { validateDefinition } from '#lib/index';
import {
	ConditionActionOption,
	ConditionMatchOn,
	TermOperator,
	type ComponentOptions,
	type Condition,
	type Field,
	type FormDefinition
} from '#lib/Utils/types';
import {
	allComponentsFormDefinition,
	cloneFixture,
	conditionFixture,
	conditionsFormDefinition,
	minimalFormDefinition
} from './fixtures/definitions';

function textField(id: string, extra: Partial<Field> = {}): Field {
	return {
		componentName: 'Text',
		htmlAttributes: { id, name: id },
		labelAttributes: { label: id },
		...extra
	} as Field;
}

function oneTab(fields: Field[], conditions?: unknown): any {
	const formDefinition: FormDefinition[] = [
		{
			tab: { id: 'main', label: 'Main', tabOrder: 1 },
			rows: [{ rowID: 1, fields }]
		}
	];
	return conditions ? { formDefinition, conditions } : formDefinition;
}

function makeAction(action: ConditionActionOption, extra: Record<string, unknown> = {}): any {
	return { id: `action-${action}`, action, ...extra };
}

function makeCondition(actions: unknown[], terms: unknown[] = []): any {
	return {
		id: 'condition-1',
		priority: 1,
		matchOn: ConditionMatchOn.All,
		terms,
		actions
	};
}

describe('validateDefinition pure API', () => {
	it('accepts valid definitions as arrays, objects, single tabs, and JSON strings', () => {
		expect(validateDefinition(cloneFixture(minimalFormDefinition))).toEqual({
			valid: true,
			errors: []
		});
		expect(validateDefinition(cloneFixture(allComponentsFormDefinition))).toEqual({
			valid: true,
			errors: []
		});
		expect(
			validateDefinition({
				formDefinition: cloneFixture(conditionsFormDefinition),
				conditions: cloneFixture(conditionFixture)
			})
		).toEqual({ valid: true, errors: [] });
		expect(
			validateDefinition(JSON.stringify({ formDefinition: cloneFixture(minimalFormDefinition) }))
		).toEqual({ valid: true, errors: [] });
		expect(
			validateDefinition({
				tab: { id: 'main', label: 'Main', tabOrder: 1 },
				rows: [{ rowID: 1, fields: [textField('a')] }]
			})
		).toEqual({ valid: true, errors: [] });
		expect(validateDefinition([])).toEqual({ valid: true, errors: [] });
		expect(
			validateDefinition(conditionsFormDefinition, { conditions: cloneFixture(conditionFixture) })
		).toEqual({ valid: true, errors: [] });
	});

	it('does not mutate the input definition', () => {
		const definition = cloneFixture(conditionsFormDefinition);
		const conditions = cloneFixture(conditionFixture);
		const snapshot = JSON.stringify({ definition, conditions });
		validateDefinition({ formDefinition: definition, conditions });
		expect(JSON.stringify({ definition, conditions })).toBe(snapshot);
	});

	it('reports broken root, tab, row, and field shapes with clear paths', () => {
		expect(validateDefinition('not json').errors[0]).toMatchObject({
			path: 'definition',
			code: 'invalid-json'
		});
		expect(validateDefinition(null as never).errors[0]).toMatchObject({
			path: 'formDefinition',
			code: 'invalid-form-definition'
		});
		expect(validateDefinition({} as never).errors[0]).toMatchObject({
			path: 'formDefinition',
			code: 'invalid-form-definition'
		});
		expect(validateDefinition({ formDefinition: 'nope' } as never).errors[0]).toMatchObject({
			path: 'formDefinition',
			code: 'invalid-form-definition'
		});

		const broken = {
			formDefinition: [
				{
					tab: { id: '', label: '', tabOrder: 0 },
					rows: [
						{ rowID: 'x', fields: [{ componentName: 'Text' }] },
						{ rowID: 1, fields: 'nope' }
					]
				}
			]
		};
		const result = validateDefinition(broken as never);
		expect(result.valid).toBe(false);
		const byCode = (code: string) => result.errors.filter((error) => error.code === code);
		expect(byCode('missing-tab-id')[0].path).toBe('formDefinition[0].tab.id');
		expect(byCode('missing-tab-label')[0].path).toBe('formDefinition[0].tab.label');
		expect(byCode('invalid-tab-order')[0].path).toBe('formDefinition[0].tab.tabOrder');
		expect(byCode('invalid-row-id')[0].path).toBe('formDefinition[0].rows[0].rowID');
		expect(byCode('invalid-html-attributes')[0].path).toBe(
			'formDefinition[0].rows[0].fields[0].htmlAttributes'
		);
		expect(byCode('missing-field-label')[0].path).toBe(
			'formDefinition[0].rows[0].fields[0].labelAttributes.label'
		);
		expect(byCode('invalid-fields')[0].path).toBe('formDefinition[0].rows[1].fields');
		expect(byCode('invalid-rows')[0]).toBeUndefined();
	});

	it('reports unknown and disabled components', () => {
		const definition = {
			formDefinition: [
				{
					tab: { id: 'main', label: 'Main', tabOrder: 1 },
					rows: [
						{
							rowID: 1,
							fields: [
								{
									componentName: 'Nope',
									htmlAttributes: { id: 'a', name: 'a' },
									labelAttributes: { label: 'A' }
								},
								textField('b')
							]
						}
					]
				}
			]
		};
		const unknown = validateDefinition(definition as never);
		expect(unknown.errors).toEqual([
			{
				path: 'formDefinition[0].rows[0].fields[0].componentName',
				message: 'Unknown component "Nope"',
				code: 'unknown-component'
			}
		]);

		const disabled = validateDefinition(oneTab([textField('b')]), {
			disableComponents: ['Text']
		});
		expect(disabled.errors).toEqual([
			expect.objectContaining({
				path: 'formDefinition[0].rows[0].fields[0].componentName',
				message: 'Component "Text" is disabled',
				code: 'disabled-component'
			})
		]);
		const alias = validateDefinition(minimalFormDefinition, { disabledComponents: ['Number'] });
		expect(alias.errors).toEqual([
			expect.objectContaining({ code: 'disabled-component', message: 'Component "Number" is disabled' })
		]);
	});

	it('reports missing and duplicate field IDs, names, labels, and choices', () => {
		const duplicateIds = {
			formDefinition: [
				{
					tab: { id: 'main', label: 'Main', tabOrder: 1 },
					rows: [
						{ rowID: 1, fields: [textField('same'), textField('same')] },
						{ rowID: 1, fields: [textField('other')] }
					]
				}
			]
		};
		const result = validateDefinition(duplicateIds as never);
		expect(result.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: 'duplicate-field-id', path: 'formDefinition[0].rows[0].fields[1].htmlAttributes.id' }),
				expect.objectContaining({ code: 'duplicate-field-name', path: 'formDefinition[0].rows[0].fields[1].htmlAttributes.name' }),
				expect.objectContaining({ code: 'duplicate-row-id', path: 'formDefinition[0].rows[1].rowID' })
			])
		);

		const fieldIssues = validateDefinition(
			{
				formDefinition: [
					{
						tab: { id: 'main', label: 'Main', tabOrder: 1 },
						rows: [
							{
								rowID: 1,
								fields: [
									{ componentName: 'Text', htmlAttributes: {}, labelAttributes: { label: '' } },
									{
										componentName: 'Select',
										htmlAttributes: { id: 'select-1', name: 'select-1' },
										labelAttributes: { label: 'Select' },
										choiceConfiguration: {
											choices: [
												{ label: 'One', value: 'one' },
												{ label: 'Other', value: 'one' },
												{ label: 'No value' }
											]
										}
									}
								]
							}
						]
					}
				]
			} as never
		);
		expect(fieldIssues.errors).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ code: 'missing-field-id', path: 'formDefinition[0].rows[0].fields[0].htmlAttributes.id' }),
				expect.objectContaining({ code: 'missing-field-label', path: 'formDefinition[0].rows[0].fields[0].labelAttributes.label' }),
				expect.objectContaining({ code: 'duplicate-choice-value', path: 'formDefinition[0].rows[0].fields[1].choiceConfiguration.choices[1].value' }),
				expect.objectContaining({ code: 'missing-choice-value', path: 'formDefinition[0].rows[0].fields[1].choiceConfiguration.choices[2].value' })
			])
		);
	});

	it('reports invalid limits and numeric settings', () => {
		const definition = {
			formDefinition: [
				{
					tab: { id: 'main', label: 'Main', tabOrder: 1 },
					rows: [
						{
							rowID: 1,
							fields: [
								textField('range', {
									componentName: 'Number',
									htmlAttributes: { id: 'range', name: 'range', min: 10, max: 5, minlength: 5, maxlength: 2 }
								}),
								textField('upload', {
									componentName: 'File Upload',
									dataAttributes: [
										{ name: 'maxFileSizeMB', value: 0 },
										{ name: 'allowedFileTypes', value: '.pdf' }
									]
								}),
								textField('stars', {
									componentName: 'Stars',
									dataAttributes: [{ name: 'countStars', value: 0 }]
								}),
								textField('section', {
									componentName: 'Section',
									dataAttributes: [{ name: 'maxItems', value: -1 }]
								})
							]
						}
					]
				}
			]
		};
		const codes = validateDefinition(definition as never).errors.map((error) => error.code);
		expect(codes).toEqual(
			expect.arrayContaining([
				'invalid-range',
				'invalid-length',
				'invalid-max-file-size',
				'invalid-star-count',
				'invalid-max-items'
			])
		);
	});

	it('reports invalid condition IDs, terms, operators, targets, and actions', () => {
		const fields = [
			textField('source'),
			{ ...textField('date'), componentName: 'Date' } as Field,
			{ ...textField('button'), componentName: 'Button' } as Field
		];
		const conditions: any[] = [
			{
				...makeCondition([
					makeAction(ConditionActionOption.Show, { objectNames: ['missing-target'] }),
					makeAction(ConditionActionOption.ShowTab, { objectNames: ['Missing Tab'] }),
					makeAction(ConditionActionOption.CustomFunction),
					makeAction(ConditionActionOption.Webhook),
					makeAction(ConditionActionOption.Redirect, { url: '   ' }),
					makeAction(ConditionActionOption.Calculation, { equation: '', targetObjectName: 'missing' }),
					makeAction(ConditionActionOption.Copy, { objectNames: ['source'], targetObjectName: 'missing' }),
					makeAction(ConditionActionOption.ShowMessage, { message: { text: '' } }),
					makeAction(ConditionActionOption.ShowResult, { message: {} })
				]),
				id: '',
				priority: Number.NaN,
				matchOn: 9,
				terms: [
					{ id: 't1', fieldName: 'missing', termOperator: TermOperator.Equals, value: 'x' },
					{ id: 't2', fieldName: 'date', termOperator: TermOperator.Contains, value: 'x' },
					{ id: 't3', fieldName: 'button', termOperator: TermOperator.IsFilled },
					{ id: 't4', fieldName: 'source', termOperator: 99, value: 'x' },
					{ id: 't4', fieldName: 'source', termOperator: TermOperator.Equals },
					{ id: 't5', fieldName: 'source', termOperator: TermOperator.Equals, value: 'x', valueType: 9 },
					{ id: 't6', fieldName: 'source', termOperator: TermOperator.Equals, valueType: 2 }
				]
			},
			{
				...makeCondition([]),
				id: 'condition-1'
			},
			{
				...makeCondition([]),
				id: 'condition-1'
			}
		];
		const result = validateDefinition(oneTab(fields, conditions));
		const paths = result.errors.map((error) => `${error.code}:${error.path}`);
		expect(paths).toEqual(
			expect.arrayContaining([
				'missing-condition-id:conditions[0].id',
				'invalid-condition-priority:conditions[0].priority',
				'invalid-condition-match-on:conditions[0].matchOn',
				'unknown-field:conditions[0].terms[0].fieldName',
				'unsupported-term-operator:conditions[0].terms[1].termOperator',
				'invalid-condition-field:conditions[0].terms[2].fieldName',
				'invalid-term-operator:conditions[0].terms[3].termOperator',
				'duplicate-term-id:conditions[0].terms[4].id',
				'missing-term-value:conditions[0].terms[4].value',
				'invalid-target-option:conditions[0].terms[5].valueType',
				'missing-target-field:conditions[0].terms[6].targetFieldName',
				'unknown-action-target:conditions[0].actions[0].objectNames[0]',
				'unknown-action-tab:conditions[0].actions[1].objectNames[0]',
				'missing-callback-name:conditions[0].actions[2].callbackName',
				'missing-action-url:conditions[0].actions[3].url',
				'missing-action-url:conditions[0].actions[4].url',
				'missing-action-equation:conditions[0].actions[5].equation',
				'unknown-action-target:conditions[0].actions[5].targetObjectName',
				'unknown-action-target:conditions[0].actions[6].targetObjectName',
				'missing-message-text:conditions[0].actions[7].message.text',
				'missing-message-text:conditions[0].actions[8].message.text',
				'duplicate-condition-id:conditions[2].id'
			])
		);
	});

	it('reports malformed condition containers, terms, and actions', () => {
		expect(
			validateDefinition(oneTab([textField('source')]), {
				conditions: 'nope' as never
			})
		).toMatchObject({
			valid: false,
			errors: [
				{
					path: 'conditions',
					message: 'conditions must be an array',
					code: 'invalid-conditions'
				}
			]
		});

		const result = validateDefinition(
			oneTab([textField('source')], [
				null,
				{
					id: 'c-shapes',
					priority: 1,
					matchOn: ConditionMatchOn.All,
					terms: 'nope',
					actions: 'nope'
				},
				{
					id: 'c-items',
					priority: 1,
					matchOn: ConditionMatchOn.All,
					terms: [null, { id: 't1', fieldName: 'source', termOperator: TermOperator.IsFilled }],
					actions: [
						null,
						{ action: ConditionActionOption.None },
						{ id: 'a1', action: 999 },
						{ id: 'a1', action: ConditionActionOption.Show, objectNames: [] }
					]
				}
			] as never)
		);
		const paths = result.errors.map((error) => `${error.code}:${error.path}`);
		expect(paths).toEqual(
			expect.arrayContaining([
				'invalid-condition:conditions[0]',
				'invalid-condition-terms:conditions[1].terms',
				'invalid-condition-actions:conditions[1].actions',
				'invalid-term:conditions[2].terms[0]',
				'invalid-action:conditions[2].actions[0]',
				'missing-action-id:conditions[2].actions[1].id',
				'invalid-action:conditions[2].actions[2].action',
				'duplicate-action-id:conditions[2].actions[3].id',
				'missing-action-target:conditions[2].actions[3].objectNames'
			])
		);
	});

	it('reports disabled condition actions and other option rules', () => {
		const conditions = [
			makeCondition(
				[
					makeAction(ConditionActionOption.Show, { objectNames: ['source'] }),
					makeAction(ConditionActionOption.Webhook, { url: 'https://example.com/hook' }),
					makeAction(ConditionActionOption.ShowResult, { message: { text: 'Done' } })
				],
				[{ id: 't1', fieldName: 'source', termOperator: TermOperator.IsFilled }]
			)
		];
		const result = validateDefinition(oneTab([textField('source')], conditions as never), {
			disabledConditionActions: [ConditionActionOption.Webhook, ConditionActionOption.ShowResult]
		});
		expect(result).toEqual({
			valid: false,
			errors: [
				{
					path: 'conditions[0].actions[1].action',
					message: 'Action "Send Webhook" is disabled',
					code: 'disabled-condition-action'
				},
				{
					path: 'conditions[0].actions[2].action',
					message: 'Action "Show Result Screen" is disabled',
					code: 'disabled-condition-action'
				}
			]
		});
	});

	it('runs componentOptions.validateDefinition hooks and converts their errors', () => {
		const hook = vi.fn((fieldInfo: { field: Field }) =>
			fieldInfo.field.htmlAttributes.id === 'first'
				? { field: fieldInfo.field, errors: ['from hook'] }
				: undefined
		);
		const componentOptions: ComponentOptions = {
			componentName: 'Text',
			validateDefinition: hook
		};
		const result = validateDefinition(
			oneTab([textField('first'), textField('second')]) as FormDefinition[],
			{ componentOptions: [componentOptions] }
		);
		expect(hook).toHaveBeenCalledTimes(2);
		expect(result).toEqual({
			valid: false,
			errors: [
				{
					path: 'formDefinition[0].rows[0].fields[0]',
					message: 'from hook',
					code: 'component-validation'
				}
			]
		});
	});
});
