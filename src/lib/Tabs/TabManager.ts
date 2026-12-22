import { get } from 'svelte/store';
import { mainDefinition, opts } from '#lib/Utils/store';
import type { FormDefinition, FormTab, BuilderOptions } from '#lib/Utils/types';
import { LibraryPrefix } from '#lib/Utils/Utils';

export class TabManager {
	constructor(public opts: BuilderOptions) {}

	static getActiveTabDefinition() {
		return get(mainDefinition).find(
			(x) => x.tab?.tabOrder == get(opts).activeTabOrderValue
		) as FormDefinition;
	}

	static numTabs() {
		return get(mainDefinition).length;
	}

	static addTab() {
		const definitions = get(mainDefinition);
		let nextOrder =
			definitions.reduce(
				(max, definition) => Math.max(max, Number(definition.tab?.tabOrder) || 0),
				0
			) + 1;
		while (definitions.some((definition) => definition.tab?.id === nextOrder.toString())) {
			nextOrder += 1;
		}

		const tab: FormTab = {
			label: nextOrder.toString(),
			id: nextOrder.toString(),
			tabOrder: nextOrder
		};
		this.MergeTabAttributes(tab);

		mainDefinition.update((current) => [...current, { tab, rows: [] }]);
		opts.update((current) => ({ ...current, activeTabOrderValue: nextOrder }));

		if (get(opts).builderAPIEvents?.onTabAdded) {
			get(opts).builderAPIEvents?.onTabAdded?.call(this, tab);
		}
	}

	//Merge any attributes defined in tabDataAttributes into the tab
	static MergeTabAttributes(tab: FormTab | undefined) {
		const options = get(opts);

		if (options.tabDataAttributes && tab) {
			if (!Array.isArray(tab.dataAttributes)) {
				tab.dataAttributes = [];
			}

			options.tabDataAttributes.forEach((attribute) => {
				//Overriding attributes that come from options matching on name
				const userOverrideAttribute = tab.dataAttributes?.filter(
					(x) => x.name == attribute.name
				)[0];

				//If not found, push to tab
				if (!userOverrideAttribute) {
					tab.dataAttributes?.push({ ...attribute });
				}
			});
		}
	}

	static deleteTab(tab: FormTab, confirmDelete = false) {
		if (confirmDelete) {
			if (!confirm('Are you sure you want to delete this tab?')) {
				return;
			}
		}

		const definitions = get(mainDefinition);
		const targetId = tab?.id;
		const targetOrder = tab?.tabOrder;
		const filtered = definitions.filter((x) => {
			if (x.tab === tab) {
				return false;
			}
			if (targetId != undefined && x.tab?.id === targetId) {
				return false;
			}
			if (targetId == undefined && targetOrder != undefined && x.tab?.tabOrder === targetOrder) {
				return false;
			}
			return true;
		});

		if (filtered.length === definitions.length) {
			return;
		}

		mainDefinition.update(() => filtered);

		//Activate the first tab (assuming there is one left), otherwise reset the active order
		if (filtered.length) {
			this.activateTab(filtered[0].tab?.tabOrder);
		} else {
			opts.update((current) => ({ ...current, activeTabOrderValue: 1 }));
		}

		if (get(opts).builderAPIEvents?.onTabDeleted) {
			get(opts).builderAPIEvents?.onTabDeleted?.call(this, tab);
		}
	}

	static getTabElement(label: string) {
		return document.getElementById(`${LibraryPrefix}-tab-${label}`);
	}

	static activateTab(tabOrder: number | undefined) {
		const options = get(opts);

		if (tabOrder == undefined || options.activeTabOrderValue == tabOrder) {
			return;
		}

		options.activeTabOrderValue = tabOrder;
		opts.update(() => options);

		if (options.builderAPIEvents?.onTabChanged) {
			options.builderAPIEvents?.onTabChanged?.call(undefined, TabManager.getActiveTabDefinition());
		}
	}
}
