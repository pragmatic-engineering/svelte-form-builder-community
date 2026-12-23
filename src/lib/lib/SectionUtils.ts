import { get } from 'svelte/store';
import { collapsedSections, mainDefinition } from '#lib/Utils/store';
import type { DefinitionRows, Field, FormDefinition } from '#lib/Utils/types';

export interface SectionConfig {
	collapsible: boolean;
	collapsed: boolean;
	repeatable: boolean;
	repeatLabel: string;
	maxItems: number;
}

export interface SectionInstance {
	headerField?: Field;
	headerRow?: DefinitionRows;
	rows: DefinitionRows[];
	repeatIndex: number;
	isClone: boolean;
}

export interface SectionGroup {
	key: string;
	sectionField?: Field;
	sectionRow?: DefinitionRows;
	instances: SectionInstance[];
	config: SectionConfig;
}

const repeatHeaderMeta = new WeakMap<Field, { sourceSectionId: string; repeatIndex: number }>();

function dataAttribute(field: Field, name: string) {
	return field.dataAttributes?.find((attribute) => attribute.name === name)?.value;
}

export function isSectionField(field: Field | undefined): boolean {
	return field?.componentName === 'Section';
}

export function getSectionConfig(field: Field): SectionConfig {
	const maxItems = Number(dataAttribute(field, 'maxItems'));
	return {
		collapsible: dataAttribute(field, 'collapsible') !== false,
		collapsed: dataAttribute(field, 'collapsed') === true,
		repeatable: dataAttribute(field, 'repeatable') === true,
		repeatLabel: String(dataAttribute(field, 'repeatLabel') || 'Item'),
		maxItems: Number.isFinite(maxItems) && maxItems > 0 ? maxItems : 0
	};
}

export function getRepeatHeaderInfo(field: Field) {
	return repeatHeaderMeta.get(field);
}

export function isSectionCollapsed(sectionId: string, config: SectionConfig): boolean {
	const state = get(collapsedSections)[sectionId];
	return state === undefined ? config.collapsed : state;
}

export function getSectionGroups(definition: FormDefinition): SectionGroup[] {
	const groups: SectionGroup[] = [];

	for (const row of definition.rows ?? []) {
		const sectionField = row.fields.find((field) => isSectionField(field));
		if (sectionField) {
			const meta = repeatHeaderMeta.get(sectionField);
			const lastGroup = groups[groups.length - 1];
			if (meta && lastGroup?.sectionField?.htmlAttributes?.id === meta.sourceSectionId) {
				lastGroup.instances.push({
					headerField: sectionField,
					headerRow: row,
					rows: [],
					repeatIndex: meta.repeatIndex,
					isClone: true
				});
				continue;
			}

			groups.push({
				key: sectionField.htmlAttributes?.id ?? `section-${groups.length}`,
				sectionField,
				sectionRow: row,
				instances: [
					{
						headerField: sectionField,
						headerRow: row,
						rows: [],
						repeatIndex: 0,
						isClone: false
					}
				],
				config: getSectionConfig(sectionField)
			});
			continue;
		}

		const group = groups[groups.length - 1];
		if (group) {
			const instance = group.instances[group.instances.length - 1];
			instance.rows.push(row);
		} else {
			groups.push({
				key: `preamble`,
				instances: [{ rows: [row], repeatIndex: 0, isClone: false }],
				config: {
					collapsible: false,
					collapsed: false,
					repeatable: false,
					repeatLabel: 'Item',
					maxItems: 0
				}
			});
		}
	}

	return groups;
}

function nextRowID(rows: DefinitionRows[]) {
	return rows.reduce((max, row) => Math.max(max, Number(row.rowID) || 0), 0) + 1;
}

function cloneFieldForRepeat(field: Field, repeatIndex: number): Field {
	const cloned = JSON.parse(JSON.stringify(field)) as Field;
	const suffix = `-r${repeatIndex + 1}`;
	cloned.htmlAttributes = cloned.htmlAttributes ?? {};
	cloned.htmlAttributes.id = `${field.htmlAttributes?.id ?? field.componentName}${suffix}`;
	cloned.htmlAttributes.name = `${field.htmlAttributes?.name ?? field.htmlAttributes?.id ?? field.componentName}${suffix}`;
	if ('defaultValue' in field) {
		cloned.htmlAttributes.value = cloned.defaultValue;
	} else if (typeof cloned.htmlAttributes.value === 'string') {
		cloned.htmlAttributes.value = '';
	} else if (Array.isArray(cloned.htmlAttributes.value)) {
		cloned.htmlAttributes.value = [];
	}
	return cloned;
}

export function addSectionRepeat(sectionId: string): boolean {
	const definitions = get(mainDefinition);
	const definition = definitions.find((item) =>
		getSectionGroups(item).some(
			(group) => group.sectionField?.htmlAttributes?.id === sectionId
		)
	);
	if (!definition) {
		return false;
	}

	const group = getSectionGroups(definition).find(
		(item) => item.sectionField?.htmlAttributes?.id === sectionId
	);
	if (!group?.sectionField || !group.instances.length) {
		return false;
	}
	if (group.config.maxItems > 0 && group.instances.length >= group.config.maxItems) {
		return false;
	}

	const nextRepeatIndex =
		group.instances.reduce((max, instance) => Math.max(max, instance.repeatIndex), 0) + 1;
	const sourceRows = group.instances[0]?.rows ?? [];
	let newRowID = nextRowID(definition.rows);
	const clonedHeader = cloneFieldForRepeat(group.sectionField, nextRepeatIndex);
	repeatHeaderMeta.set(clonedHeader, { sourceSectionId: sectionId, repeatIndex: nextRepeatIndex });

	const newRows: DefinitionRows[] = [
		{ rowID: newRowID++, fields: [clonedHeader] },
		...sourceRows.map((row) => ({
			rowID: newRowID++,
			fields: row.fields.map((field) => cloneFieldForRepeat(field, nextRepeatIndex))
		}))
	];

	// Insert after this section's current rows, before the next normal Section.
	const sectionRowIndex = definition.rows.indexOf(group.sectionRow as DefinitionRows);
	let insertionIndex = definition.rows.length;
	for (let index = sectionRowIndex + 1; index < definition.rows.length; index++) {
		const row = definition.rows[index];
		const hasSection = row.fields.some((field) => isSectionField(field));
		const hasOriginalSection = row.fields.some(
			(field) => isSectionField(field) && !repeatHeaderMeta.get(field)
		);
		if (hasSection && hasOriginalSection) {
			insertionIndex = index;
			break;
		}
	}

	definition.rows.splice(insertionIndex, 0, ...newRows);
	mainDefinition.set([...definitions]);
	return true;
}

export function removeSectionRepeat(sectionId: string, repeatIndex: number): boolean {
	const definitions = get(mainDefinition);
	let changed = false;

	for (const definition of definitions) {
		const startIndex = definition.rows.findIndex((row) =>
			row.fields.some((field) => {
				const meta = repeatHeaderMeta.get(field);
				return meta?.sourceSectionId === sectionId && meta.repeatIndex === repeatIndex;
			})
		);
		if (startIndex === -1) {
			continue;
		}

		let endIndex = definition.rows.length;
		for (let index = startIndex + 1; index < definition.rows.length; index++) {
			if (definition.rows[index].fields.some((field) => isSectionField(field))) {
				endIndex = index;
				break;
			}
		}
		definition.rows.splice(startIndex, endIndex - startIndex);
		changed = true;
		break;
	}

	if (changed) {
		mainDefinition.set([...definitions]);
	}
	return changed;
}

export function isFieldInHiddenOrCollapsedSection(definition: FormDefinition, fieldId: string) {
	if (!fieldId) {
		return false;
	}
	for (const group of getSectionGroups(definition)) {
		if (!group.sectionField) {
			continue;
		}
		const sectionId = group.sectionField.htmlAttributes?.id ?? group.key;
		const isHidden =
			group.sectionField.hidden ||
			isSectionCollapsed(sectionId, group.config);
		if (!isHidden) {
			continue;
		}
		const containsField = group.instances.some(
			(instance) =>
				instance.headerField?.htmlAttributes?.id === fieldId ||
				instance.rows.some((row) =>
					row.fields.some((field) => field.htmlAttributes?.id === fieldId)
				)
		);
		if (containsField) {
			return true;
		}
	}
	return false;
}
