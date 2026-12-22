<script lang="ts">
	import { DefinitionManager } from '#lib/lib/DefinitionManager';
	import { optionsProcessorStore, opts } from '#lib/Utils/store';
	import type { BuilderOptions } from '#lib/Utils/types';
	import { CScope } from '#lib/Utils/Utils';
	import { validateDefinitions } from '#lib/lib/Validation';
	import { TabManager } from '#lib/Tabs/TabManager';
	import { toast } from '#lib/toast';

	export let contentData: string;
	export let customContentData: any;

	function validate() {
		let validationErrors = JSON.stringify(
			validateDefinitions().flatMap((x) => x.errors),
			undefined,
			2
		);

		if (validationErrors == '[]') {
			validationErrors = 'No errors ✔️';
		}

		contentData = validationErrors;
	}

	function getData() {
		contentData = DefinitionManager.getData(undefined);
	}

	function safeDownloadStamp() {
		const now = new Date();
		const pad = (value: number) => String(value).padStart(2, '0');
		return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
	}

	function downloadDefinition() {
		const blob = new Blob([DefinitionManager.getData(undefined)], {
			type: 'application/json'
		});
		const link = window.URL.createObjectURL(blob);
		const element = document.createElement('a');
		element.href = link;
		element.download = `FormDefinition-${safeDownloadStamp()}.json`;
		document.body.appendChild(element);
		element.click();
		element.remove();
		setTimeout(() => window.URL.revokeObjectURL(link), 0);
		toast.success('Definition exported');
	}

	async function onFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const selectedFile = input.files?.[0];
		if (selectedFile) {
			await readFile(selectedFile);
		}
		// Reset so selecting the same file again still fires a change event
		input.value = '';
	}

	async function readFile(selectedFile: File) {
		try {
			const definition = JSON.parse(await selectedFile.text()) as BuilderOptions;
			if (!definition || !Array.isArray(definition.formDefinition)) {
				throw new Error('The file does not contain a formDefinition list.');
			}
			if (!confirm('Replace the current form with this imported definition?')) {
				return;
			}
			await $optionsProcessorStore.ReLoadDefinition(definition);
			toast.success('Definition imported');
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Could not read the file.';
			toast.error(`Import failed: ${message}`);
		}
	}

	function clearCurrentTab() {
		const tab = TabManager.getActiveTabDefinition()?.tab;
		if (!tab || !confirm('Clear every field from this tab?')) {
			return;
		}
		DefinitionManager.clearData(tab);
		toast.success('Current tab cleared');
	}

	function clearAllTabs() {
		if (!confirm('Clear every tab and field in this form?')) {
			return;
		}
		DefinitionManager.clearData();
		toast.success('Form cleared');
	}

	async function runCustomTool(tool: NonNullable<typeof $opts.customBuildTools>[number]) {
		contentData = '';
		customContentData = await tool.onClick.call(undefined, {});
	}
</script>

{#if !$opts.disabledBuildTools?.getData}
	<button type="button" class="tool-button" on:click={getData}>Show definition</button>
{/if}

{#if !$opts.disabledBuildTools?.validateDefinition}
	<button type="button" class="tool-button" on:click={validate}>Validate definition</button>
{/if}

{#if !$opts.disabledBuildTools?.exportDefinition}
	<button type="button" class="tool-button" on:click={downloadDefinition}>Export definition</button>
{/if}

	{#if !$opts.disabledBuildTools?.importDefinition}
		<div class="file-input">
			<input
				type="file"
				id={CScope('file-import')}
				class="file"
				accept="application/json,.json"
				on:change={onFileChange}
			/>
			<label for={CScope('file-import')} class="tool-button">Import definition</label>
		</div>
	{/if}

{#if !$opts.disabledBuildTools?.clearCurrentTab}
	<button type="button" class="tool-button" on:click={clearCurrentTab}>Clear current tab</button>
{/if}

{#if !$opts.disabledBuildTools?.clearData}
	<button type="button" class="tool-button" on:click={clearAllTabs}>Clear all tabs</button>
{/if}

{#if $opts.customBuildTools}
	{#each $opts.customBuildTools as tool}
		<button type="button" class="tool-button" on:click={() => runCustomTool(tool)}>{tool.buttonText}</button>
	{/each}
{/if}

<style>
	.file-input {
		position: relative;
	}

	.file {
		opacity: 0;
		width: 0.1px;
		height: 0.1px;
		position: absolute;
		left: 0;
		top: 0;
		pointer-events: none;
	}

	.file-input label {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}

	.file-input label:focus-within {
		outline: 2px solid #2563eb;
		outline-offset: 1px;
	}
</style>
