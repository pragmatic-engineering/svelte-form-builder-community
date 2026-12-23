import { get } from 'svelte/store';
import { builderMountCount, optionsProcessorStore } from '#lib/Utils/store';
import type { Condition, FormDefinition } from '#lib/Utils/types';

export type ReloadFormDefinitionInput =
	| FormDefinition[]
	| {
			formDefinition: FormDefinition[];
			conditions?: Condition[];
	  };

export async function reloadFormDefinition(definition: ReloadFormDefinitionInput): Promise<void> {
	if (get(builderMountCount) < 1) {
		throw new Error('Cannot reload the form definition: no FormBuilder is mounted.');
	}

	const processor = get(optionsProcessorStore);
	if (!processor || typeof processor.ReLoadDefinition !== 'function') {
		throw new Error('Cannot reload the form definition: no FormBuilder is mounted.');
	}

	const payload = Array.isArray(definition)
		? { formDefinition: definition }
		: {
				formDefinition: definition?.formDefinition ?? [],
				conditions: definition?.conditions
			};

	await processor.ReLoadDefinition(payload);
}
