import { nanoid } from 'nanoid';
import {
	componentInstances,
	conditionManager,
	importedComponents,
	mainDefinition,
	optionsProcessorStore,
	opts,
	selectedField,
	showPropertyPanel
} from '#lib/Utils/store';
import { get } from 'svelte/store';
import merge from 'lodash.merge';
import cloneDeep from 'lodash.clonedeep';
import { TabManager } from '#lib/Tabs/TabManager';
import type { BuilderOptions, FieldInfo } from '#lib/Utils/types';
import type { Field, FormDefinition, FormTab } from '#lib/Utils/types';
import type { ComponentImport, FieldGroup, SvelteFBComponent } from '#lib/Utils/types';
import type { HTMLAttributes } from '#lib/Utils/other-types/svelte-types';

export class DefinitionManager {
	static getFieldComponent(field: Field) {
		return get(importedComponents).find(
			(x) => x.componentOptions.componentName == field.componentName
		) as ComponentImport;
	}

	static getData(space: number | string | undefined = 2) {
		const result: Partial<BuilderOptions> = {};

		const customFieldMap = new Map<string, Field>();

		DefinitionManager.visitAllFields((field) => {
			const instance = this.getFieldInstance(field);

							if (instance && instance.customFormDefinitionSerialization && field.htmlAttributes?.id) {
					const serializedField = instance.customFormDefinitionSerialization();
					if (serializedField) {
						customFieldMap.set(field.htmlAttributes.id as string, serializedField);
					}
				}
		});

		//If any fields had custom serialization needs then return definition using that replacing the field
					if (customFieldMap.size) {
				const tmp = cloneDeep(get(mainDefinition));

			if (tmp) {
				for (const definition of tmp) {
					definition.rows.forEach((row) => {
						row.fields.forEach((field, i) => {
							if (customFieldMap.has(field.htmlAttributes.id as string)) {
								row.fields[i] = customFieldMap.get(field.htmlAttributes.id as string) as Field;
							}
						});
					});
				}
			}

			result.formDefinition = tmp;
		} else {
			//Normal return
			result.formDefinition = get(mainDefinition);
		}

		//Wipe out the field property before returning conditions
		const tmpConditons = cloneDeep(get(conditionManager)?.conditions ?? []);
		for (const condition of tmpConditons) {
			for (const term of condition.terms ?? []) {
				for (const key in term) {
					if (Object.prototype.hasOwnProperty.call(term, key)) {
						if (key == 'field') {
							delete term[key];
						}
					}
				}
			}
		}
		result.conditions = tmpConditons;

		return JSON.stringify(result, undefined, space);
	}

	public static processField(field: Field) {
		//If new, initialize htmlAttributes
		if (!field.htmlAttributes) {
			field.htmlAttributes = {};
		}

		//Set label as component name if this is a new field and has no label
		if (!field.htmlAttributes.id && !field.labelAttributes) {
			field.labelAttributes = { label: field.componentName };

			//Don't give paragraph a default label
			if (field.componentName == 'Paragraph') {
				field.labelAttributes.label = '';
			}
		}

		//Autogenerate id if one not provided
		field.htmlAttributes.id =
			field.htmlAttributes.id ?? DefinitionManager.GenerateFieldIdentifier(field);
		field.htmlAttributes.name = field.htmlAttributes.name ?? field.htmlAttributes.id;

		const fieldComponent = DefinitionManager.getFieldComponent(field);
		if (fieldComponent) {
			DefinitionManager.SetupAttributes(field, fieldComponent);
		}
	}

	//Reasonably unique/short name in the form of [ComponentName]-[randomID]
	private static GenerateFieldIdentifier(field: Field) {
		//Replace all non-alpha numeric
		return `${field.componentName.replace(/[\W_]+/g, '')}-${nanoid(8)}`;
	}

	private static SetupAttributes(field: Field, componentImport: ComponentImport) {
		this.SetupHtmlAttributes(field, componentImport);
		this.SetupDataAttributes(field, componentImport);
	}

	private static SetupHtmlAttributes(field: Field, componentImport: ComponentImport) {
		if (componentImport.componentOptions.htmlAttributes) {
			if (!field.htmlAttributes) {
				//If the fields' component defines a set of attributes, copy them all to the field the first time
				field.htmlAttributes = merge({}, componentImport.componentOptions.htmlAttributes);
				//field.htmlAttributes = Object.assign({}, componentImport.componentOptions.htmlAttributes);
			} else {
				field.htmlAttributes = merge(
					{},
					componentImport.componentOptions.htmlAttributes,
					field.htmlAttributes
				);
				//field.htmlAttributes = Object.assign({}, componentImport.componentOptions.htmlAttributes, field.htmlAttributes);
			}
		}
	}

	private static SetupDataAttributes(field: Field, componentImport: ComponentImport) {
		if (!Array.isArray(field.dataAttributes)) {
			field.dataAttributes = [];
		}

		if (componentImport.componentOptions.dataAttributes) {
			if (!field.dataAttributes) {
				//If the fields' component defines a set of attributes, copy them all to the field the first time
				field.dataAttributes = Array.from(componentImport.componentOptions.dataAttributes);
			} else {
				componentImport.componentOptions.dataAttributes.forEach((componentDefinitionAttribute) => {
					//If there exists a new attribute on the component level that doesn't exist on the field level, add it
					const fieldAttribute = field.dataAttributes?.some(
						(x) => x.name == componentDefinitionAttribute.name
					);
					if (!fieldAttribute) {
						field.dataAttributes?.push({ ...componentDefinitionAttribute });
					}
				});
			}
		}
	}

	public static moveFieldToNewRow(tabID: string, field: Field, newRowAtIndex: number) {
		this.deleteField(tabID, field);

		const definitions = get(mainDefinition);
		for (const definition of definitions) {
			if (definition.tab?.id == tabID) {
				definition.rows.splice(newRowAtIndex, 0, {
					rowID: definition.rows.length + 1,
					fields: [field]
				});
			}
		}

		mainDefinition.update(() => definitions);
	}

	public static moveFieldToExistingRow(
		tabID: string,
		field: Field,
		rowIndex: number,
		fieldIndex: number | undefined
	) {
		const copiedField: Field = JSON.parse(JSON.stringify(field));
		const rowDeletedIndex = this.deleteField(tabID, field);

		//If the delete resulted in the whole row being deleted, and the source row was greater than the target row, reduce the incoming index by 1
		if (rowDeletedIndex != undefined && rowIndex > rowDeletedIndex) {
			rowIndex--;
			if (rowIndex < 0) {
				rowIndex = 0;
			}
		}

		const definitions = get(mainDefinition);

		for (const definition of definitions) {
			if (definition.tab?.id == tabID) {
				const targetRows = definition.rows[rowIndex];
				if (targetRows.fields) {
					if (fieldIndex != undefined) {
						targetRows.fields.splice(fieldIndex, 0, copiedField);
					} else {
						targetRows.fields.push(field);
					}
				}
			}
		}

		mainDefinition.update(() => definitions);
	}

	static copyField(tabID: string, field: Field) {
		const copiedField: Field = cloneDeep(field);
		copiedField.htmlAttributes = copiedField.htmlAttributes ?? {};
		copiedField.htmlAttributes.id = undefined;
		copiedField.htmlAttributes.name = undefined;

		const info = DefinitionManager.getFieldInfo({ id: field.htmlAttributes?.id });
		if (info?.field && info.tab?.id === tabID) {
			return DefinitionManager.addFieldToTab(
				tabID,
				copiedField,
				info.row,
				info.fieldIndex != undefined ? info.fieldIndex + 1 : undefined
			);
		}

		return DefinitionManager.addFieldToTab(tabID, copiedField);
	}

	public static async addFieldToTab(
		tabID: string,
		field: Field,
		rowIndex: number | undefined = undefined,
		fieldIndex: number | undefined = undefined
	) {
		//Dynamically Import the Component if necessary
		await get(optionsProcessorStore).ImportComponent(field.componentName);

		const definitions = get(mainDefinition);

		if (definitions) {
			for (const definition of definitions) {
				if (definition.tab?.id == tabID) {
					this.processField(field);

					if (rowIndex != undefined) {
						if (fieldIndex != undefined) {
							//Add to a specific column of a specific row
							const targetRows = definition.rows[rowIndex];
							targetRows.fields.splice(fieldIndex, 0, field);
						} else {
							//Add to new row specified at index
							definition.rows.splice(rowIndex, 0, {
								rowID: DefinitionManager.nextRowID(definition.rows),
								fields: [field]
							});
						}
					} else {
						//Add to bottom
						definition.rows.push({
							rowID: DefinitionManager.nextRowID(definition.rows),
							fields: [field]
						});
					}
				}
			}
		}

		mainDefinition.update(() => definitions);

		if (get(opts).builderAPIEvents?.onComponentAdded) {
			get(opts).builderAPIEvents?.onComponentAdded?.call(this, field);
		}

		return field;
	}

	public static async addFieldGroupToTab(tabID: string, fieldGroup: FieldGroup[]) {
		const fields: Field[] = [];

		if (fieldGroup) {
			for (const group of fieldGroup) {
				let firstFieldInfo: FieldInfo | undefined;

				for (const [i, field] of group.fields.entries()) {
					const fieldToAdd = merge({}, field);
					if (i == 0) {
						//First field from the group will give back tab/row data for the subsequent fields
						const addedField = await this.addFieldToTab(tabID, fieldToAdd);
						firstFieldInfo = this.getFieldInfo({ id: addedField.htmlAttributes.id });
						fields.push(addedField);
					} else {
						const addedField = await this.addFieldToTab(tabID, fieldToAdd, firstFieldInfo?.row, i);
						fields.push(addedField);
					}
				}
			}
		}

		return fields;
	}

	public static deleteField(tabID: string, field: Field, confirmDelete = false) {
		if (confirmDelete) {
			if (!confirm('Are you sure you want to delete this field?')) {
				return;
			}
		}

		const definitions = get(mainDefinition);
		let rowDeletedIndex: number | undefined;
		let found = false;

		for (const [definitionIndex, definition] of definitions.entries()) {
			if (definition.tab?.id != tabID) {
				continue;
			}

			for (let rowIndex = 0; rowIndex < definition.rows.length; rowIndex++) {
				const row = definition.rows[rowIndex];
				const fieldIndex = DefinitionManager.findFieldIndex(row.fields, field);
				if (fieldIndex === -1) {
					continue;
				}

				row.fields.splice(fieldIndex, 1);
				found = true;
				if (row.fields.length === 0) {
					DefinitionManager.removeRow(definitionIndex, rowIndex, definitions);
					rowDeletedIndex = rowIndex;
				}
				break;
			}

			if (found) {
				break;
			}
		}

		if (!found) {
			return;
		}

		mainDefinition.update(() => [...definitions]);

		if (get(selectedField)?.htmlAttributes?.id === field.htmlAttributes?.id) {
			selectedField.set(null);
			showPropertyPanel.set(false);
		}

		if (get(opts).builderAPIEvents?.onComponentDeleted) {
			get(opts).builderAPIEvents?.onComponentDeleted?.call(this, field);
		}

		return rowDeletedIndex;
	}

	private static findFieldIndex(fields: Field[], field: Field): number {
		const id = field.htmlAttributes?.id;
		if (id) {
			const byId = fields.findIndex((item) => item.htmlAttributes?.id === id);
			if (byId !== -1) {
				return byId;
			}
		}
		return fields.indexOf(field);
	}

	private static nextRowID(rows: FormDefinition['rows']): number {
		return rows.reduce((max, row) => Math.max(max, Number(row.rowID) || 0), 0) + 1;
	}

	public static getFieldPosition(tabID: string, field: Field) {
		const definition = get(mainDefinition).find((item) => item.tab?.id === tabID);
		if (!definition) {
			return;
		}
		return DefinitionManager.findFieldPosition(definition, field);
	}

	private static findFieldPosition(definition: FormDefinition, field: Field) {
		for (let row = 0; row < definition.rows.length; row++) {
			const fieldIndex = DefinitionManager.findFieldIndex(definition.rows[row].fields, field);
			if (fieldIndex !== -1) {
				return { row, field: fieldIndex };
			}
		}
		return undefined;
	}

	public static canMoveField(tabID: string, field: Field, direction: -1 | 1) {
		const definition = get(mainDefinition).find((item) => item.tab?.id === tabID);
		const position = definition ? DefinitionManager.findFieldPosition(definition, field) : undefined;
		if (!definition || !position) {
			return false;
		}

		if (direction === -1) {
			return position.row > 0 || position.field > 0;
		}

		const row = definition.rows[position.row];
		return position.field < row.fields.length - 1 || position.row < definition.rows.length - 1;
	}

	public static moveFieldByDirection(tabID: string, field: Field, direction: -1 | 1) {
		let changed = false;
		const definitions = get(mainDefinition);
		const definition = definitions.find((item) => item.tab?.id === tabID);
		if (!definition) {
			return false;
		}

		const position = DefinitionManager.findFieldPosition(definition, field);
		if (!position) {
			return false;
		}

		const { row: rowIndex, field: fieldIndex } = position;
		const row = definition.rows[rowIndex];
		const targetFieldIndex = fieldIndex + direction;

		if (targetFieldIndex >= 0 && targetFieldIndex < row.fields.length) {
			const [moved] = row.fields.splice(fieldIndex, 1);
			row.fields.splice(targetFieldIndex, 0, moved);
			changed = true;
		} else {
			const targetRowIndex = rowIndex + direction;
			if (targetRowIndex >= 0 && targetRowIndex < definition.rows.length) {
				const targetRow = definition.rows[targetRowIndex];
				const [moved] = row.fields.splice(fieldIndex, 1);
				if (direction === -1) {
					targetRow.fields.push(moved);
				} else {
					targetRow.fields.unshift(moved);
				}
				if (row.fields.length === 0) {
					definition.rows.splice(rowIndex, 1);
				}
				changed = true;
			}
		}

		if (changed) {
			mainDefinition.update(() =>
				definitions.map((item) =>
					item === definition ? DefinitionManager.snapshotDefinition(definition) : item
				)
			);
		}
		return changed;
	}

	public static moveFieldRelative(
		tabID: string,
		field: Field,
		targetField: Field,
		position: 'before' | 'after'
	) {
		if (
			field === targetField ||
			(field.htmlAttributes?.id &&
				field.htmlAttributes.id === targetField.htmlAttributes?.id)
		) {
			return false;
		}

		const definitions = get(mainDefinition);
		const definition = definitions.find((item) => item.tab?.id === tabID);
		if (!definition) {
			return false;
		}

		const sourcePosition = DefinitionManager.findFieldPosition(definition, field);
		if (!sourcePosition) {
			return false;
		}
		if (!DefinitionManager.findFieldPosition(definition, targetField)) {
			return false;
		}

		const sourceRow = definition.rows[sourcePosition.row];
		const [moved] = sourceRow.fields.splice(sourcePosition.field, 1);
		if (sourceRow.fields.length === 0) {
			definition.rows.splice(sourcePosition.row, 1);
		}

		const targetPosition = DefinitionManager.findFieldPosition(definition, targetField);
		if (!targetPosition) {
			return false;
		}

		const targetRow = definition.rows[targetPosition.row];
		targetRow.fields.splice(position === 'before' ? targetPosition.field : targetPosition.field + 1, 0, moved);
		mainDefinition.update(() =>
			definitions.map((item) =>
				item === definition ? DefinitionManager.snapshotDefinition(definition) : item
			)
		);
		return true;
	}

	private static snapshotDefinition(definition: FormDefinition): FormDefinition {
		return {
			...definition,
			rows: definition.rows.map((row) => ({
				...row,
				fields: [...row.fields]
			}))
		};
	}

	private static removeRow(
		definitionIndex: number | undefined,
		rowIndex: number | undefined,
		definitions: FormDefinition[]
	) {
		if (definitionIndex != undefined && rowIndex != undefined) {
			definitions[definitionIndex].rows.splice(rowIndex, 1);

			if (get(opts).builderAPIEvents?.onRowDeleted) {
				get(opts).builderAPIEvents?.onRowDeleted?.call(this, rowIndex);
			}
		}
	}

	public getFieldsForRow(rowID: number, definition: FormDefinition) {
		return definition.rows.find((x) => x.rowID == rowID)?.fields;
	}

			public static getFieldInfo(
			queryHtmlAttributes: HTMLAttributes<HTMLElement>
		): FieldInfo | undefined {
			const definitions = get(mainDefinition);
			const result = {} as FieldInfo;
			const queryId = queryHtmlAttributes.id;
			const queryName = queryHtmlAttributes.name;

			if (queryId == null && queryName == null) {
				return undefined;
			}

			for (const definition of definitions) {
				for (let rowIndex = 0; rowIndex < definition.rows.length; rowIndex++) {
					const row = definition.rows[rowIndex];
					for (let fieldIndex = 0; fieldIndex < row.fields.length; fieldIndex++) {
						const field = row.fields[fieldIndex];
						const matchesId = queryId != null && field.htmlAttributes?.id === queryId;
						const matchesName = queryName != null && field.htmlAttributes?.name === queryName;

						if (matchesId || matchesName) {
							result.field = field;
							result.row = rowIndex;
							result.fieldIndex = fieldIndex;
							result.tab = definition.tab as FormTab;
							result.componentImport = this.getFieldComponent(result.field);
							return result;
						}
					}
				}
			}

			return undefined;
		}

	//Clear all the data or for a single tab
	public static clearData(tab?: FormTab) {
		const definitions = get(mainDefinition);
		if (tab) {
			const tabDefinition = definitions.filter((x) => x.tab == tab)[0];
			if (tabDefinition) {
				tabDefinition.rows = [];
			}

			mainDefinition.update(() => [...definitions]);
		} else {
			mainDefinition.set([]);
			TabManager.addTab();
		}

		selectedField.set(null);
		showPropertyPanel.set(false);
	}

	public static visitAllFields(callback: (field: Field) => void) {
		const definitions = get(mainDefinition);
		if (definitions) {
			for (const definition of definitions) {
				definition.rows.forEach((row) => {
					row.fields.forEach((field) => {
						callback(field);
					});
				});
			}
		}
	}

	public static visitAllFieldInstances(
		callback: (fieldInfo: FieldInfo, instance: SvelteFBComponent) => void
	) {
		const instances = get(componentInstances);
		if (instances) {
			for (const id in instances) {
				const componentInstance = instances[id];
				if (!componentInstance) {
					continue;
				}

				const fieldInfo = DefinitionManager.getFieldInfo({ id: id });
				if (fieldInfo) {
					callback(fieldInfo, componentInstance);
				}
			}
		}
	}

			public static getFieldInstance(field: Field): SvelteFBComponent {
			const instances = get(componentInstances);
			return instances[field?.htmlAttributes?.id as string];
		}

	public static getDefinitionByField(field: Field) {
		const definitions = get(mainDefinition);

		for (const definition of definitions) {
			for (const rows of definition.rows) {
				if (rows.fields.includes(field)) {
					return definition;
				}
			}
		}
	}
}
