# Svelte Form Builder

Svelte Form Builder is a no-code/low-code, drag-and-drop form builder library for Svelte 5. It includes 28 standard components, 5 advanced components, Condition Management, and a fully typed TypeScript API. It is open source under the [GPL-3.0 license](https://svelte-form-builder-docs.vercel.app/en/license/gpl3).

## Key capabilities

- Create, edit, and preview forms directly in the browser.
- Arrange fields and tabs with drag-and-drop, with touch-friendly controls for mobile.
- Import and export form definitions as JSON.
- Define validation rules, custom attributes, themes, and custom styling.
- Extend the builder with custom components and validation or serialization hooks.
- Build responsive forms for desktop and mobile.
- Use TypeScript type definitions with Svelte 5.
- Add advanced inputs with AutoComplete, Matrix, Rich Text, Signature Pad, and Table components.
- Build dynamic forms and workflows with Conditions based on reusable Terms and Actions.

## Installation

Requires Svelte 5 or newer. Node.js 22.23.4 or newer is required for local development and builds.

```sh
npm install @pragmatic-engineering/svelte-form-builder-community
```

```svelte
<script lang="ts">
  import { FormBuilder } from "@pragmatic-engineering/svelte-form-builder-community";
  import type { BuilderOptions } from "@pragmatic-engineering/svelte-form-builder-community";

  let options: Partial<BuilderOptions> = {
    formDefinition: []
  };
</script>

<FormBuilder {options} />
```

The builder runs in the browser. In SvelteKit, render it on the client or load it after mount when the page cannot run browser-only code during server rendering.

## Components

### 28 standard components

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
