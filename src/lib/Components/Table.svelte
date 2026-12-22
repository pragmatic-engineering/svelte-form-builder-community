<!-- https://github.com/olifolkerd/tabulator -->
<script lang="ts">
	import type {
		Field,
		FormTab,
		ComponentOptions,
		ValidationError,
		ValidationResult
	} from '#lib/Utils/types';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';

	import { onDestroy, onMount } from 'svelte';
	import { view } from '#lib/Utils/store';
	import merge from 'lodash.merge';
	import {
		TabulatorFull as Tabulator,
		type CellComponent,
		type ColumnComponent,
		type ColumnDefinition,
		type ColumnLookup,
		type MenuObject,
		type Options
	} from 'tabulator-tables';
	import { QuickMenuUtils } from '#lib/Form/QuickMenu/QuickMenuUtils';
	import { addAndSelectExternalTab } from '#lib/Form/PropertyPanel/PropertyPanel.svelte';
	import { cleanColumnTitle } from '#lib/Form/PropertyPanel/PropertyPanelComponentSpecific/Table/TableColumnSpecific.svelte';
	import { CScope, RemoveAlphaNumeric } from '#lib/Utils/Utils';
	import Icon from '#lib/Utils/MiscComponents/Icon.svelte';
	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;
	import { conditionManager } from '#lib/Utils/store';

	export function validateUserInput(): ValidationResult {
		let errorResult: ValidationError = { field: field, errors: [] };
		if (!table || !field) {
			return errorResult;
		}

		let validationResult: ReturnType<Tabulator['validate']>;
		try {
			validationResult = table.validate();
		} catch {
			return errorResult;
		}

		if (minRequiredRows && table.getRows().length < minRequiredRows) {
			errorResult.errors.push(
				`${field.labelAttributes?.label} - Must have minimum of ${minRequiredRows} rows`
			);
		}

		if (Array.isArray(validationResult)) {
			for (const invalidCell of validationResult as CellComponent[]) {
				const cellValidation = invalidCell.validate();

				const columnTitle = cleanColumnTitle(invalidCell.getColumn().getDefinition());
				const rowNumber = invalidCell.getRow().getPosition();

				if (Array.isArray(cellValidation)) {
					for (const validation of cellValidation) {
						let validationType = validation.type;
						let validationParams = validation.parameters ?? '';

						errorResult.errors.push(
							`${field.labelAttributes?.label} - ${columnTitle}, Row ${rowNumber} failed (${validationType}) validation ${validationParams}`.trim()
						);
					}
				}
			}
		}

		return errorResult;
	}

	export function customReset() {
		if (table) {
			table.setData(field?.defaultValue ?? []);
		}
	}

	export function customUserInputSerialization() {
		if (table) {
			try {
				return table.getData();
			} catch {
				// Tabulator may not be ready or may be destroyed.
			}
		}

		return field?.htmlAttributes?.value ?? [];
	}

	function getCurrentColumns(): ColumnDefinition[] {
		if (table && !destroyed) {
			try {
				return table.getColumnDefinitions();
			} catch {
				// Tabulator may not be ready or may be destroyed.
			}
		}

		return field?.customAttribute?.tableOptions?.columns ?? [];
	}

	function getLiveColumns(columns: ColumnDefinition[] | undefined): ColumnDefinition[] {
		return removeDeleteColumn(columns ?? []).map((column) => {
			const copiedColumn = merge({}, column);
			delete copiedColumn.headerMenu;
			return copiedColumn;
		});
	}

	function getSerializableColumns(
		columns: ColumnDefinition[] | undefined
	): ColumnDefinition[] {
		return getLiveColumns(columns).map((column) => {
			column.title = cleanColumnTitle(column);
			return column;
		});
	}

	export function customFormDefinitionSerialization(): Field {
		const copiedField = merge({}, field) as Field;
		copiedField.htmlAttributes = copiedField.htmlAttributes ?? {};
		copiedField.customAttribute = copiedField.customAttribute ?? {};
		copiedField.customAttribute.tableOptions = copiedField.customAttribute.tableOptions ?? {};
		copiedField.customAttribute.tableOptions.columns = getSerializableColumns(getCurrentColumns());
		copiedField.htmlAttributes.value = customUserInputSerialization();

		return copiedField;
	}

	let destroyed = false;

	export function syncFieldData() {
		if (!table || !field || destroyed) {
			return;
		}

		try {
			field.htmlAttributes = field.htmlAttributes ?? {};
			field.htmlAttributes.value = table.getData();
			if ($view == 'build') {
				field.defaultValue = field.htmlAttributes.value;
			}
			field.customAttribute = field.customAttribute ?? {};
			field.customAttribute.tableOptions = field.customAttribute.tableOptions ?? {};
			field.customAttribute.tableOptions.columns = getLiveColumns(
				table.getColumnDefinitions()
			);
		} catch {
			// Tabulator may not be ready or may be destroyed.
		}
	}

	let tableElement: HTMLDivElement;

	export function getTable() {
		return table;
	}

	let selectedColumn: ColumnComponent;
	export function getSelectedColumn() {
		return selectedColumn;
	}
	export function setSelectedColumn(column: ColumnComponent) {
		selectedColumn = column;
	}

	let table: Tabulator;
	let formParent: DOMRect | undefined;
	let sizeCheckInterval: ReturnType<typeof setInterval> | undefined;
	onMount(() => {
		if (!field) {
			return;
		}

		field.htmlAttributes = field.htmlAttributes ?? {};
		field.customAttribute = field.customAttribute ?? {};
		field.customAttribute.tableOptions = field.customAttribute.tableOptions ?? {};
		if (!Array.isArray(field.customAttribute.tableOptions.columns)) {
			field.customAttribute.tableOptions.columns = [];
		}

		//Use this to set the width of the tabulator table so it doesn't grow beyond the initial parent div size if adding more columns
		sizeCheckInterval = setInterval(() => {
			if (!tableElement) {
				if (sizeCheckInterval !== undefined) {
					clearInterval(sizeCheckInterval);
					sizeCheckInterval = undefined;
				}
				return;
			}
			formParent = tableElement.closest(`.${CScope('container')}`)?.getBoundingClientRect();
			if (formParent?.width && sizeCheckInterval !== undefined) {
				clearInterval(sizeCheckInterval);
				sizeCheckInterval = undefined;
			}
		}, 100);

		const defaultTableOptions: Options = {
			height: '100%',
			maxHeight: '100%',
			reactiveData: true,
			layout: 'fitColumns',
			tabEndNewRow: true,
			clipboard: true,
			data: field.htmlAttributes.value,
			columns: field.customAttribute.tableOptions.columns
		};

		const options: Options = merge(
			{},
			defaultTableOptions,
			field.customAttribute.tableOptions.instanceOptions
		);

		if (options.columns) {
			if ($view != 'build' && !canDeleteRows) {
				options.columns = removeDeleteColumn(options.columns);
			}

			for (const column of options.columns) {
				column.headerMenu = getColumnHeaderMenu(column);

				//If disabled is set on the table, make all columns not editable and ensure the delete column isn't added and Add Row button is removed
				if ($view != 'build' && field.htmlAttributes.disabled) {
					column.editable = false;
				}
			}
		}

		table = new Tabulator(tableElement, options);

		table.on('tableBuilt', () => {
			if (destroyed || !table) {
				return;
			}

			syncFieldData();

			//During Build, add a default column if none available
			if ($view == 'build' && !table.getColumns().length) {
				addDefaultColumn();
			}

			//During build, always allow a Delete column
			if ($view == 'build') {
				addDeleteColumn();
			}

			redraw();
		});

		table.on('dataChanged', () => {
			syncFieldData();
			if (field) {
				$conditionManager?.EvaluateFieldValue?.(undefined, field);
			}
		});

		window.addEventListener('resize', redraw);
	});

	function removeDeleteColumn(columns: ColumnDefinition[]) {
		return columns.filter((x) => x.tooltip != 'Delete');
	}

	function redraw() {
		setTimeout(() => {
			if (destroyed || !table) {
				return;
			}
			try {
				table.redraw();
			} catch {
				// Ignore redraw after teardown.
			}
		}, 50);
	}

	function addDeleteColumn() {
		setTimeout(() => {
			if (destroyed || !table) {
				return;
			}
							if (!hasDeleteColumn()) {
					Promise.resolve(
						table.addColumn({
							title: '',
							formatter: 'buttonCross',
							tooltip: 'Delete',
							download: false,
							width: 40,
							hozAlign: 'center',
							cellClick: function (e, cell) {
								cell.getRow().delete();
							}
						})
					)
						.then(() => syncFieldData())
						.catch(() => undefined);
				}
		}, 100);
	}

	function hasDeleteColumn() {
		if (!table) {
			return false;
		}
		let columns: ColumnDefinition[] = table.getColumnDefinitions();
		if (columns.some((x) => x.tooltip == 'Delete')) {
			return true;
		}

		return false;
	}

	function newColumn(insertBefore?: boolean, positionTarget?: ColumnLookup) {
		//Wrapped in timeout else tabulator threw internal error
		setTimeout(() => {
			if (destroyed || !table) {
				return;
			}
							const title = `Column ${table.getColumns().length + 1}`;
				Promise.resolve(
					table.addColumn(
						{
							title: title,
							editor: 'input',
							field: RemoveAlphaNumeric(title),
							headerMenu: getColumnHeaderMenu()
						},
						insertBefore,
						positionTarget
					)
				)
					.then(() => syncFieldData())
					.catch(() => undefined);

				redraw();
		}, 100);
	}

	function getColumnHeaderMenu(column?: ColumnDefinition) {
		if (column && column.tooltip == 'Delete') {
			return undefined;
		}

		const buildHeaderColumnMenu: MenuObject<ColumnComponent>[] = [
			{
				label: 'Delete Column',
				action: (_e, column) => {
					if (hasDeleteColumn() && table.getColumns().length == 2) {
						alert('At least 1 Column should exist');
						return;
					}

					if (field.dataAttributes?.find((x) => x.name == 'confirmDeleteColumn')?.value == true) {
						if (
							!confirm(`Are you sure you want to delete column ${column.getDefinition().title}?`)
						) {
							return;
						}
					}

											Promise.resolve(column.delete())
							.then(() => syncFieldData())
							.catch(() => undefined);
					}
				},
			{
				label: 'New Left Column',
				action: (_e, column) => {
					newColumn(true, column);
				}
			},
			{
				label: 'New Right Column',
				action: (_e, column) => {
					newColumn(false, column);
				}
			},
			{
				label: 'Properties',
				action: (_e, column) => {
					setTimeout(() => {
						QuickMenuUtils.editField(field);
						addAndSelectExternalTab('Column');
						selectedColumn = column;
					}, 100);
				}
			}
		];

		if ($view == 'build') {
			return buildHeaderColumnMenu;
		}

		return undefined;
	}

	function addDefaultColumn() {
		newColumn();
	}

	onDestroy(() => {
		if (sizeCheckInterval !== undefined) {
			clearInterval(sizeCheckInterval);
			sizeCheckInterval = undefined;
		}
		syncFieldData();
		destroyed = true;
		if (table) {
			try {
				table.destroy();
			} catch {
				// Ignore errors when Tabulator is already torn down.
			}
		}
		window.removeEventListener('resize', redraw);
	});

	function downloadTableData() {
		if (!table || !field) {
			return;
		}
		const date = new Date();

		table.download(
			'csv',
			`${field.htmlAttributes?.id}-${date.toLocaleDateString()}- ${date.toLocaleTimeString()}.csv`
		);
	}

	$: minRequiredRows = field?.dataAttributes?.find((x) => x.name == 'minRequiredRows')?.value;

	$: canAddRows =
		!field?.htmlAttributes?.disabled &&
		field?.dataAttributes?.find((x) => x.name == 'canAddRows')?.value;
	$: canDeleteRows =
		!field?.htmlAttributes?.disabled &&
		field?.dataAttributes?.find((x) => x.name == 'canDeleteRows')?.value;
	$: canExportCSV =
		$view == 'build' || field?.dataAttributes?.find((x) => x.name == 'canExportCSV')?.value;

	$: tableAttrs = (field?.htmlAttributes ?? {}) as any;
	$: hasTools = canExportCSV;
	let showTools: boolean;

	export function isEmpty() {
		return !isFilled();
	}

	export function isFilled() {
		if (table && !destroyed) {
			const rows = table.getRows();

			for (const row of rows) {
				const rowData = row.getData();
				for (const dataIndex in rowData) {
					if (rowData[dataIndex]) {
						return true;
					}
				}
			}
		}

		return false;
	}
</script>

{#if field}
	<div on:pointerleave on:pointerenter class="wrapper">
		<GroupSlot bind:field>
			<div class="table-controls">
				<div>
					{#if hasTools}
						<span title="Tools">
							<Icon type="Tools" on:click={() => (showTools = !showTools)} />
						</span>
					{/if}

					{#if $view == 'build' || canAddRows}
						<button
							title="Add Row"
							style="border:none;background-color:white"
							on:click={() => table?.addRow({})}
						>
							<Icon type="SquarePlus" />
						</button>
					{/if}

					{#if showTools}
						<div class="table-tools">
							{#if canExportCSV}
								<div title="Export to CSV">
									<button title="Export to CSV" on:click={downloadTableData}>
										Export to CSV
										<Icon type="Download" />
									</button>
								</div>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<ComponentLabel {field} />
			<div
				{...tableAttrs}
				style:width={`${formParent?.width}px`}
				bind:this={tableElement}
			></div>
		</GroupSlot>
	</div>
{/if}

<svelte:head>
	<!-- <link
		href={`/node_modules/tabulator-tables/dist/css/${
			field.dataAttributes?.find((x) => x.name == 'theme')?.value
		}`}
		rel="stylesheet"
	/> -->
</svelte:head>

<style>
	.wrapper {
		min-height: 200px;
	}

	.table-controls {
		display: flex;
		justify-content: space-between;
	}

	.table-tools {
		margin: 10px;
	}
</style>
