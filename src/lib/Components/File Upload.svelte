<script lang="ts">
	import type {
		Field,
		FormTab,
		ComponentOptions,
		FileUploadSerialization,
		ValidationResult
	} from '#lib/Utils/types';
	import { convertDataAttributes } from '#lib/Utils/Utils';
	import ComponentLabel from '#lib/Utils/ComponentUtilities/ComponentLabel.svelte';
	import GroupSlot from '#lib/Utils/ComponentUtilities/GroupSlot.svelte';
	import { conditionManager, opts } from '#lib/Utils/store';
	import { get } from 'svelte/store';

	export let field: Field;
	export let componentOptions: ComponentOptions;
	export let tab: FormTab;
	void field;
	void componentOptions;
	void tab;

	let input: HTMLInputElement;
	let selectedFiles: File[] = [];
	let uploadedEntries: FileUploadSerialization[] = [];
	let validationErrors: string[] = [];
	let uploadProgress: number | null = null;
	let isDragging = false;
	let uploadVersion = 0;
	let pendingUpload: Promise<FileUploadSerialization[]> = Promise.resolve([]);

	function dataAttribute(name: string) {
		return field.dataAttributes?.find((attribute) => attribute.name === name)?.value;
	}

	function maxFileSizeBytes() {
		const megabytes = Number(dataAttribute('maxFileSizeMB'));
		return Number.isFinite(megabytes) && megabytes > 0 ? megabytes * 1024 * 1024 : 0;
	}

	function allowedTypes() {
		const fromData = String(dataAttribute('allowedFileTypes') ?? '')
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
		const fromAccept = String(field.htmlAttributes.accept ?? '')
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
		return [...new Set([...fromData, ...fromAccept])];
	}

	function isFileTypeAllowed(file: File, types: string[]) {
		if (!types.length) {
			return true;
		}
		const fileName = file.name.toLowerCase();
		const fileType = (file.type || '').toLowerCase();
		return types.some((rawType) => {
			const type = rawType.toLowerCase();
			if (type.startsWith('.')) {
				return fileName.endsWith(type);
			}
			if (type.endsWith('/*')) {
				return fileType.startsWith(type.slice(0, -1));
			}
			return fileType === type;
		});
	}

	function validateFiles(files: File[]) {
		const errors: string[] = [];
		const validFiles: File[] = [];
		const maxBytes = maxFileSizeBytes();
		const types = allowedTypes();

		for (const file of files) {
			let valid = true;
			if (maxBytes && file.size > maxBytes) {
				errors.push(`${file.name} is larger than ${dataAttribute('maxFileSizeMB')} MB.`);
				valid = false;
			}
			if (!isFileTypeAllowed(file, types)) {
				errors.push(`${file.name} is not an allowed file type.`);
				valid = false;
			}
			if (valid) {
				validFiles.push(file);
			}
		}

		validationErrors = errors;
		return validFiles;
	}

	async function getBase64(file: File, onProgress?: (percent: number) => void) {
		return new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onprogress = (event) => {
				if (event.lengthComputable && event.total > 0) {
					onProgress?.((event.loaded / event.total) * 100);
				}
			};
			reader.onload = () => {
				let encoded = reader.result && reader.result.toString().replace(/^data:(.*,)?/, '');
				if (encoded) {
					if (encoded.length % 4 > 0) {
						encoded += '='.repeat(4 - (encoded.length % 4));
					}
				}
				onProgress?.(100);
				resolve(encoded as string);
			};
			reader.onerror = (error) => reject(error);
			reader.readAsDataURL(file);
		});
	}

	async function readFiles(files: File[]) {
		if (!files.length) {
			uploadProgress = null;
			return [];
		}

		const results: FileUploadSerialization[] = [];
		uploadProgress = 0;
		const handler = get(opts).fileUploadHandler;

		for (let index = 0; index < files.length; index++) {
			const file = files[index];
			const updateProgress = (percent: number) => {
				const part = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
				uploadProgress = Math.round(((index + part / 100) / files.length) * 100);
			};

			try {
				if (handler) {
					const customResult = await handler(file, {
						field,
						onProgress: updateProgress
					});
					results.push(customResult as FileUploadSerialization);
					updateProgress(100);
				} else {
					const base64 = await getBase64(file, updateProgress);
					results.push({
						name: file.name,
						size: file.size,
						type: file.type,
						base64
					});
				}
			} catch (error) {
				validationErrors = [
					...validationErrors,
					`${file.name} could not be uploaded.`
				];
				console.error(error);
			}
		}

		uploadProgress = 100;
		return results;
	}

	async function handleFiles(fileList: FileList | File[] | null | undefined, event?: Event) {
		if (!fileList) {
			selectedFiles = [];
			validationErrors = [];
			uploadedEntries = [];
			uploadProgress = null;
			uploadVersion++;
			pendingUpload = Promise.resolve([]);
			if (event) {
				$conditionManager.EvaluateFieldValue(event, field, []);
			}
			return;
		}

		const incoming = Array.from(fileList);
		const limited = field.htmlAttributes.multiple ? incoming : incoming.slice(0, 1);
		const validFiles = validateFiles(limited);
		selectedFiles = validFiles;
		uploadedEntries = [];
		uploadVersion++;
		const version = uploadVersion;
		const nextUpload = readFiles(validFiles);
		pendingUpload = nextUpload.then((results) => {
			if (version === uploadVersion) {
				uploadedEntries = results;
				if (results.length === 0) {
					uploadProgress = null;
				}
			}
			return results;
		});
		const results = await pendingUpload;
		if (event) {
			await $conditionManager.EvaluateFieldValue(event, field, results);
		}
	}

	async function handleInputChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		await handleFiles(target.files, event);
	}

	async function handleDrop(event: DragEvent) {
		isDragging = false;
		const dropped = event.dataTransfer?.files;
		if (!dropped?.length) {
			return;
		}
		const incoming = Array.from(dropped);
		const limited = field.htmlAttributes.multiple ? incoming : incoming.slice(0, 1);
		try {
			const transfer = new DataTransfer();
			limited.forEach((file) => transfer.items.add(file));
			input.files = transfer.files;
		} catch {
			// Browsers and test environments may not allow assigning input.files.
		}
		await handleFiles(limited, event as unknown as Event);
	}

	export async function customGetUserData() {
		return pendingUpload;
	}

	export function customGetDisplayedFiles() {
		return uploadedEntries;
	}

	export function validateUserInput(): ValidationResult {
		if (validationErrors.length) {
			return { field, errors: [...validationErrors] };
		}
	}

	export function customClear() {
		if (input) {
			input.value = '';
		}
		selectedFiles = [];
		uploadedEntries = [];
		validationErrors = [];
		uploadProgress = null;
		uploadVersion++;
		pendingUpload = Promise.resolve([]);
	}
</script>

<GroupSlot bind:field>
	<ComponentLabel {field} />

	<div
		class="file-dropzone"
		class:dragging={isDragging}
		on:dragover|preventDefault={() => (isDragging = true)}
		on:dragleave={() => (isDragging = false)}
		on:drop|preventDefault={handleDrop}
	>
		<input
			{...field.htmlAttributes}
			{...convertDataAttributes(field.dataAttributes)}
			type="file"
			class="file-input"
			bind:this={input}
			on:pointerleave
			on:pointerenter
			on:invalid
			on:change={handleInputChange}
			on:change={componentOptions?.events?.onchange}
			on:input={componentOptions?.events?.oninput}
			on:blur={componentOptions?.events?.onblur}
			on:focus={componentOptions?.events?.onfocus}
			on:invalid={componentOptions?.events?.oninvalid}
		/>
		<div class="dropzone-content" aria-hidden="true">
			<strong>Drag and drop files here</strong>
			<span>or click to choose files</span>
		</div>
	</div>

	{#if validationErrors.length}
		<div class="file-errors" role="alert">
			{#each validationErrors as error}
				<p>{error}</p>
			{/each}
		</div>
	{/if}

	{#if selectedFiles.length}
		<ul class="selected-files" aria-label="Selected files">
			{#each selectedFiles as file}
				<li>{file.name}</li>
			{/each}
		</ul>
	{/if}

	{#if uploadProgress !== null}
		<div class="upload-progress">
			<progress max="100" value={uploadProgress}></progress>
			<span>{uploadProgress}%</span>
		</div>
	{/if}
</GroupSlot>

<style>
	.file-dropzone {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 110px;
		padding: 16px;
		border: 2px dashed var(--sfb-border, #cbd5e1);
		border-radius: 10px;
		background: var(--sfb-surface-alt, #f8fafc);
		color: var(--sfb-text, #1f2937);
		text-align: center;
		transition:
			border-color 150ms ease,
			background-color 150ms ease;
	}

	.file-dropzone.dragging {
		border-color: var(--sfb-accent, #2563eb);
		background: var(--sfb-accent-soft, #eff6ff);
	}

	.file-dropzone:focus-within {
		outline: 2px solid var(--sfb-accent, #2563eb);
		outline-offset: 2px;
	}

	.file-input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: pointer;
	}

	.dropzone-content {
		display: flex;
		flex-direction: column;
		gap: 4px;
		pointer-events: none;
	}

	.dropzone-content span {
		color: var(--sfb-text-muted, #64748b);
		font-size: 13px;
	}

	.file-errors {
		margin-top: 6px;
		color: var(--sfb-danger, #b91c1c);
		font-size: 13px;
	}

	.file-errors p {
		margin: 2px 0;
	}

	.selected-files {
		margin: 6px 0 0;
		padding-left: 18px;
		color: var(--sfb-text-muted, #475569);
		font-size: 13px;
	}

	.upload-progress {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 6px;
		color: var(--sfb-text-muted, #475569);
		font-size: 13px;
	}

	.upload-progress progress {
		flex: 1;
		height: 8px;
	}
</style>
