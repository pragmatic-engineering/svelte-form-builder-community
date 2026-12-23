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

## Validating definitions outside the browser

Use `validateDefinition()` to check a saved or imported form definition in Node or the browser. It does not use the DOM, Svelte stores, or a mounted `FormBuilder`.

```ts
import {
	ConditionActionOption,
	validateDefinition
} from '@pragmatic-engineering/svelte-form-builder-community';

const result = validateDefinition(definition, {
	disableComponents: ['Table'],
	disabledConditionActions: [ConditionActionOption.Webhook]
});

if (!result.valid) {
	for (const error of result.errors) {
		console.log(error.path, error.message, error.code);
	}
}
```

`definition` can be a `FormDefinition[]` list, an exported definition object with `formDefinition` and `conditions`, or a JSON string. The result shape is:

```ts
{
  valid: boolean;
  errors: Array<{
    path: string;
    message: string;
    code?: string;
  }>;
}
```

Options match the relevant `BuilderOptions` names:

- `disableComponents`: component names that are not allowed. `disabledComponents` is accepted as an alias.
- `disabledConditionActions`: condition actions that are not allowed. It accepts enum values and stable string names.
- `componentOptions`: component options with `validateDefinition` hooks to run for matching fields.
- `conditions`: optional conditions list when the first argument is a `FormDefinition[]` list.

The validator checks definition shape, unknown and disabled components, field IDs and labels, duplicate field IDs and choice values, invalid numeric limits, condition IDs, term fields and operators, action targets, and disabled condition actions. `BuilderAPI.validate()` and the builder tools keep their current behavior.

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

Use `disabledConditionActions` to hide selected actions in the builder and block them when conditions are evaluated. Import `ConditionActionOption` from the package to choose actions:

```svelte
<script lang="ts">
	import {
		ConditionActionOption,
		FormBuilder
	} from '@pragmatic-engineering/svelte-form-builder-community';
	import type { BuilderOptions } from '@pragmatic-engineering/svelte-form-builder-community';

	let options: Partial<BuilderOptions> = {
		formDefinition: [],
		disabledConditionActions: [
			ConditionActionOption.Webhook,
			ConditionActionOption.Redirect,
			ConditionActionOption.CustomFunction,
			ConditionActionOption.ShowResult
		]
	};
</script>

<FormBuilder {options} />
```

If you omit `disabledConditionActions` or leave it empty, all actions stay available. `BuilderAPI.validate()` and `validateDefinitions()` report an error for a condition that uses a disabled action. The option accepts enum values and stable string names, for example `[ConditionActionOption.Webhook, 'Redirect']`.

### Condition enums and stable names

The condition enums are exported from the package root as runtime values and TypeScript types: `ConditionActionOption`, `ConditionMatchOn`, `TermOperator`, and `TargetOption`. Their numeric values are stable and match saved definitions.

Use the helpers to convert between enum values and canonical member names:

```ts
import {
	ConditionActionOption,
	ConditionMatchOn,
	TargetOption,
	TermOperator,
	conditionActionFromName,
	conditionActionToName,
	conditionMatchOnFromName,
	conditionMatchOnToName,
	targetOptionFromName,
	targetOptionToName,
	termOperatorFromName,
	termOperatorToName
} from '@pragmatic-engineering/svelte-form-builder-community';

conditionActionToName(ConditionActionOption.Webhook); // 'Webhook'
conditionActionFromName('Webhook'); // ConditionActionOption.Webhook
conditionActionFromName('not-an-action'); // undefined

termOperatorToName(TermOperator.NotEquals); // 'NotEquals'
termOperatorFromName('NotEquals'); // TermOperator.NotEquals
```

`conditionActionNames`, `conditionMatchOnNames`, `termOperatorNames`, and `targetOptionNames` are frozen maps from enum value to name. The `ToName` helpers return the canonical enum member name. The `FromName` helpers accept a string and return `undefined` for unknown names. Name matching is exact and case-sensitive. The name types `ConditionActionName`, `ConditionMatchOnName`, `TermOperatorName`, and `TargetOptionName` are also exported from the package root.

`disabledConditionActions` in `BuilderOptions` and `validateDefinition()` options accepts both enum values and string names:

```ts
let options: Partial<BuilderOptions> = {
	formDefinition: [],
	disabledConditionActions: [ConditionActionOption.Webhook, 'Redirect']
};
```

### Evaluating conditions outside the browser

Use `evaluateConditions()` in Node or the browser to compute field state from a saved definition and submitted answers. It is pure: it does not use the DOM, Svelte stores, or mounted components, and it does not change the input definition or answers.

```ts
import {
	ConditionActionOption,
	evaluateConditions
} from '@pragmatic-engineering/svelte-form-builder-community';

const result = evaluateConditions(
	definition,
	{ source: 'yes', notes: 'Keep this' },
	{ disabledConditionActions: [ConditionActionOption.Webhook, 'Redirect'] }
);

if (!result.valid) {
	console.log(result.errors);
}
```

`definition` accepts an object with `formDefinition` and `conditions`, a JSON string (for example from `BuilderAPI.getDefinitionData()`), a `FormDefinition[]` list, or one tab. When you pass a list, pass conditions in `options.conditions`. `answers` is a plain object keyed by field `htmlAttributes.name`. Values use the same shapes the renderer produces for each component.

`options` are optional:

- `disabledConditionActions`: blocks actions. Accepts enum values and string names.
- `allowedConditionActions`: optional allow-list for actions. Accepts enum values and string names.
- `conditions`: conditions when the definition input is a `FormDefinition[]` list.
- `strict`: default `true`. It reports broken field references and invalid term or action shapes. If `false`, broken references and invalid terms are ignored, but unsupported, disabled, and disallowed actions still return errors.

Supported actions are `Show`, `Hide`, `Require`, `UnRequire`, `Enable`, `Disable`, and `ShowMessage`. `None` is allowed as a no-op. Other actions, such as `Clear`, `Copy`, `Calculation`, `Webhook`, `Redirect`, `CustomFunction`, `ShowResult`, and tab actions, return an `unsupported-condition-action` error. An action blocked by `disabledConditionActions` returns `disabled-condition-action`. An action outside `allowedConditionActions` returns `disallowed-condition-action`.

The result has this shape:

```ts
{
  valid: boolean;
  errors: Array<{
    conditionId?: string;
    message: string;
    code?: string;
  }>;
  fields: Record<string, {
    visible: boolean;
    required: boolean;
    disabled: boolean;
  }>;
  values: Record<string, unknown>;
  messages: Array<{ text: string; type?: string; duration?: number }>;
}
```

- `fields` has an entry for every input field in the definition. Keys use `htmlAttributes.name`, or `htmlAttributes.id` when the name is missing.
- `values` has the effective value for every input field. It starts from `answers[name]`, or the field default value when that answer is missing. `Hide` clears an input value to `null` and disables the input. `Show` makes the input visible and enabled again but does not restore the old value.
- `messages` contains `ShowMessage` output in evaluation order. `type` defaults to `'info'`. `duration` is present when the action sets it.
- Evaluation skips conditions with `disabled: true`. It supports `ALL` and `ANY` match modes, all term operators, field values and `OtherField` term values, and the package empty-value rules (`undefined`, `null`, `''`, `false`, and `[]` are empty).
- Priority conflicts, opposite actions, multiple matching conditions, shared active actions, cascading, and undo follow the browser rules. A higher-priority active condition blocks a conflicting lower-priority action. An inactive condition runs the opposite action during undo.
- `ShowMessage` actions run in this evaluator and appear in `messages`. Initial-load skips from the browser renderer do not apply.
- The function returns errors for missing term fields, missing action targets, invalid operators, invalid actions, and unsupported or blocked actions. With the default `strict: true`, `valid` is `false` when any error exists.
- For server validation, use `fields[name].visible`, `fields[name].required`, and `fields[name].disabled` together with `values[name]`. Follow the submission rules in the next section: do not require or accept hidden or disabled field values.

### Conditions behavior contract

Conditions run only in the `preview` and `render` views. They do not change the definition in the `build` view. This section describes the exact browser behavior so a server can apply the same rules.

#### Field actions

- **Show**: sets `hidden = false`. For input fields that can be used in conditions, it also sets `htmlAttributes.disabled = false`. It does not change `required`. It does not restore a value cleared by `Hide`. Display and container fields (`Button`, `Header`, `Paragraph`, `Divider`, `Section`, `Audio`, `Video`, `Link`, `Picture`, `Canvas`) only get `hidden = false`.
- **Hide**: sets `hidden = true`. For input fields, if `htmlAttributes.value` is not `undefined`, it sets `value = null`, then sets `htmlAttributes.disabled = true`. It does not call `customClear`, so internal component state can stay in memory. Display and container fields only get `hidden = true`; their value and `disabled` state do not change.
- **Disable**: sets `htmlAttributes.disabled = true`. It keeps `hidden` and `htmlAttributes.value`.
- **Enable**: sets `htmlAttributes.disabled = false`. It keeps `hidden` and `htmlAttributes.value`.
- **Require**: sets `htmlAttributes.required = true`. It does not change the value, `hidden`, or `disabled` state.
- **UnRequire**: sets `htmlAttributes.required = false`.
- **Clear**: if the mounted component has a `customClear` function, the action calls it and stops. Built-in `customClear` functions are:
  - `File Upload`: clears selected files, uploaded entries, errors, progress, and pending upload.
  - `Signature`: clears the pad and sets `htmlAttributes.value = null`.
  - `Stars`: sets `score = 0` and `htmlAttributes.value = 0`.
  - Custom components can define `customClear`.
  If there is no mounted component or no `customClear`, `Checkbox Group`, `Radio Group`, and `Select` get `htmlAttributes.value = []` and `htmlAttributes.checked = false`. Every other component gets `htmlAttributes.value = ''`. `Clear` does not change `hidden`, `disabled`, or `required`. `Clear` has no undo.
- **None**: does nothing.
- **Copy**: copies the source field's user data to `targetObjectName`. Undo clears the target with the `Clear` rule.
- **Calculation**: evaluates `equation` and sets `targetObjectName` to the result. Undo does nothing.
- **ShowTab**: sets the tab element to `display: block` and runs `Show` on every field in the tab. Undo runs `HideTab`.
- **HideTab**: sets the tab element to `display: none` and runs `Hide` on every field in the tab. Undo runs `ShowTab`.
- **ShowResult**, **CustomFunction**, **Redirect**, **Webhook**, **FocusField**, **SkipToField**, **ShowMessage**, **ActivateTab**: side-effect actions. `ShowResult` undo clears the result screen. `CustomFunction` undo calls the handler with `phase: 'undo'`. The other actions do nothing on undo.

#### Value and state rules

- `Hide` clears the value to `null` but stores no backup. `Show` and `Enable` do not restore the old value. The form user must enter or select a value again.
- For components that keep data outside `htmlAttributes.value`, `Hide` only clears `htmlAttributes.value`. Their internal data can remain in memory. This includes `Checkbox Group` and `Radio Group` (their "Other" text), `Stars` (its score), `File Upload` (uploaded entries), `Signature` (drawn strokes), `RichText` (editor state), and `Table` (table rows). `serialize()` still uses these component hooks when the field is enabled again. Use `Clear` to clear internal component data.
- `Require` and `UnRequire`, `Disable` and `Enable`, and `Show` and `Hide` are opposite pairs. The action writes the field property directly. The library does not save the static value from the definition.
- When a condition is not met, or becomes disabled, its actions are undone. `Require` undo runs `UnRequire` (`required = false`). `UnRequire` undo runs `Require` (`required = true`). `Disable` undo runs `Enable` (`disabled = false`). `Enable` undo runs `Disable` (`disabled = true`). `Show` undo runs `Hide` (clears value and disables input fields). `Hide` undo runs `Show` (shows and enables inputs without restoring the value).
- A disabled condition does not apply its actions. If it was active, its actions are undone once and its active flags are reset.
- Actions disabled with `disabledConditionActions` do not run and are not undone.

#### Evaluation order, priority, and cascading

- Conditions are evaluated only for fields that are term sources. When a term field value changes, the manager evaluates every condition that uses that field in a term. Terms always read current field values.
- Conditions run in the order of the `conditions` array. Actions run in the order of the condition's `actions` array, and targets run in the order of `objectNames`.
- A lower priority number means higher priority. If a condition's terms are met and a higher-priority enabled condition also has its terms met, the lower-priority action is skipped when the two actions conflict on the same target. Conflicting pairs are `Show`/`Hide`, `Enable`/`Disable`, `Require`/`UnRequire`, and `ShowTab`/`HideTab`. Other action pairs do not block each other.
- After all matching conditions for the trigger field run, `Undo` runs for each condition that evaluated to false. If another condition has the same action type on the same target and is still active, the `Undo` is skipped. This keeps a shared state from two conditions.
- Actions that change a field call condition evaluation for that field. A condition can therefore trigger other conditions (cascading). A condition that keeps changing another field can create a loop.
- On initial load, `Copy`, `Clear`, `ShowMessage`, `Calculation`, `CustomFunction`, `Redirect`, `FocusField`, `Webhook`, and `ShowResult` are skipped. `Show`, `Hide`, `Require`, `UnRequire`, `Enable`, `Disable`, `ShowTab`, `HideTab`, `ActivateTab`, and `SkipToField` run on initial load.

#### Serialization

`RenderAPI.getData()`, `RenderManager.serialize()`, and `onSubmit(data)` use the same serialized list.

- The serializer iterates mounted component instances only. An entry is included when the instance is mounted, `htmlAttributes.name` is not empty, and `htmlAttributes.disabled` is not `true`.
- The serializer does not check `hidden`. Input fields hidden by `Hide` or `HideTab` are also disabled, so they are omitted. A hidden display field that is not disabled is still included. A field with `hidden: true` in the definition but `disabled` not set is also included.
- A field with `disabled: true` is omitted from the serialized list, including fields disabled by `Disable` or `Hide`.
- The value uses this order: `customGetUserData()` result (awaited), then `customUserInputSerialization()` result (awaited), then `htmlAttributes.value`. If the result is `null` or `undefined`, it becomes `''`. Values such as `false`, `0`, `[]`, and `''` stay as they are. Empty fields are still included as entries.
- Built-in value sources: `Checkbox Group` returns the selected values plus the "Other" text, `Radio Group` returns the selected value or "Other" text, `Stars` returns its score, `File Upload` returns uploaded entries, `Signature` returns drawn strokes or `htmlAttributes.value`, and `Table` returns its live rows. Other built-in components use `htmlAttributes.value`.
- `DefinitionManager.getData()` is different: it exports the definition and conditions, not user input values.
- If a client sends a value for a disabled or hidden field, the browser flow does not include it when the field is disabled. The library does not parse raw client payloads on a server. A server should recompute the condition state, remove values for disabled fields (and for hidden input fields hidden by `Hide`/`HideTab`), then validate the result.

#### Validation

- `validateUserInputs(tab?)`, `RenderAPI.validate()`, and form submit skip a field when it is hidden (`field.hidden`), disabled (`htmlAttributes.disabled`), on another tab when `tab` is given, or inside a hidden or collapsed `Section`. They also skip fields that are not mounted.
- Standard HTML validation reads the DOM element `validity` and skips fields with no DOM element or with `disableStandardHTMLValidityCheck: true`. `componentOptions.validateUserInput` and the component's `validateUserInput` hooks also run for checked fields.
- `required` is effective only when the field is not skipped and `htmlAttributes.required` is `true` at that moment. A field hidden or disabled by a condition is not required in validation and is omitted from serialization. A condition `Require` sets `required = true`; an active `UnRequire`, or an inactive `Require`, sets `required = false`.
- A value sent by a client for a hidden or disabled field should be ignored or removed on the server. Do not validate it and do not use it in business logic.
- Server-side mirror: evaluate conditions in the documented order and priority, update `hidden`, `disabled`, `required`, and values, then skip disabled and hidden fields for validation and output.

## Documentation

- [Documentation](https://svelte-form-builder-docs.vercel.app/en/intro/docs)
- [Installation](https://svelte-form-builder-docs.vercel.app/en/intro/install)
- [Conditions documentation](https://svelte-form-builder-docs.vercel.app/en/conditions/intro)
