# Svelte Form Builder

Svelte Form Builder is a no-code/low-code, drag-and-drop form builder library for Svelte 5. It includes 29 standard components, 5 advanced components, Condition Management, and a fully typed TypeScript API. It is open source under the [MIT license](https://svelte-form-builder-docs.vercel.app/en/license/mit).

## Key capabilities

- Create, edit, and preview forms directly in the browser.
- Arrange fields and tabs with drag-and-drop, with touch-friendly controls for mobile.
- Import and export form definitions as JSON.
- Define validation rules, custom attributes, themes, and custom styling.
- Extend the builder with custom components and validation or serialization hooks.
- Build responsive forms for desktop and mobile.
- Use TypeScript type definitions with Svelte 5.
- Add advanced inputs with AutoComplete, Matrix, Rich Text, Signature Pad, and Table components.
- Build dynamic forms and workflows with Conditions based on reusable Terms and Actions, including redirects, focus, webhooks, custom callbacks, and result screens.
- Group related fields with collapsible, repeatable Sections, and insert built-in or custom field presets.
- Upload files with drag and drop, validation, progress, and custom upload handlers.

## Installation

Requires Svelte 5 or newer. Node.js 22.23.4 or newer is required for local development and builds.

```sh
npm install @pragmatic-engineering/svelte-form-builder-community
```

```svelte
<script lang="ts">
	import { FormBuilder } from '@pragmatic-engineering/svelte-form-builder-community';
	import type { BuilderOptions } from '@pragmatic-engineering/svelte-form-builder-community';

	let options: Partial<BuilderOptions> = {
		formDefinition: []
	};
</script>

<FormBuilder {options} />
```

The builder runs in the browser. In SvelteKit, render it on the client or load it after mount when the page cannot run browser-only code during server rendering.

## Loading and reloading form definitions

Each new `<FormBuilder>` mount loads its own `formDefinition`. A second mount does not reuse the definition of the first mount.

To change the form without remounting, use `reloadFormDefinition()`:

```svelte
<script lang="ts">
	import {
		FormBuilder,
		reloadFormDefinition
	} from '@pragmatic-engineering/svelte-form-builder-community';
	import type {
		BuilderOptions,
		FormDefinition
	} from '@pragmatic-engineering/svelte-form-builder-community';

	let options: Partial<BuilderOptions> = {
		formDefinition: []
	};
	let nextDefinition: FormDefinition[] = [];

	async function loadAnotherForm() {
		await reloadFormDefinition(nextDefinition);
	}
</script>

<FormBuilder {options} />
```

`reloadFormDefinition()` accepts a `FormDefinition[]`, or an object with `formDefinition` and optional `conditions`.

- Mount a `FormBuilder` before you call `reloadFormDefinition()`.
- Keep only one builder active at a time. Builder state is shared between active instances.

## Components

### 29 standard components

- Audio
- Button
- Canvas
- Checkbox Group
- Color
- Date
- DateTime
- Divider
- File Upload
- Header
- Hidden
- Link
- Meter
- Month
- Number
- Paragraph
- Password
- Picture
- Progress
- Radio Group
- Range
- Section
- Select
- Star
- Text
- Text Area
- Time
- Video
- Week

### 5 advanced components

- AutoComplete
- Matrix
- Rich Text
- Signature Pad
- Table

### Condition Management

Condition Management is a module based on Terms and Actions. Terms define whether actions are evaluated. You can combine multiple Terms and choose whether ALL terms must match or ANY term must match.

## Documentation

- [Documentation](https://svelte-form-builder-docs.vercel.app/en/intro/docs)
- [Installation](https://svelte-form-builder-docs.vercel.app/en/intro/install)
- [Conditions documentation](https://svelte-form-builder-docs.vercel.app/en/conditions/intro)
