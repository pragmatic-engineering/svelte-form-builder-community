# Changelog

All notable changes to this project are documented in this file.

## [2.2.0] - 2026-12-23

### Added

- **Disabled condition actions option**: `disabledConditionActions` hides selected actions in the condition action picker, chooses the first allowed action as the default for new actions, and blocks disabled actions during condition evaluation and undo. `validateDefinitions()` and `validateDefinition()` report disabled actions in conditions. The option accepts `ConditionActionOption` values and stable string names. (#22)
- **Pure definition validation API**: `validateDefinition()` validates a saved or imported form definition in Node or the browser without a DOM, Svelte stores, or a mounted `FormBuilder`. It accepts a `FormDefinition[]` list, an exported definition object with `formDefinition` and `conditions`, a single tab, or a JSON string. Options support `disableComponents` (and its `disabledComponents` alias), `disabledConditionActions`, `componentOptions.validateDefinition` hooks, and a separate `conditions` list. Errors include stable `path` and `code` values. (#23)
- **Condition behavior contract**: documented the exact browser rules for condition field actions, values and state, evaluation order, priority conflicts, cascading, initial-load skips, serialization, and validation. Added tests for the contract and made `validateUserInputs()` skip disabled fields, matching serialization and condition behavior. (#24)
- **Pure condition evaluator**: `evaluateConditions()` computes field state, effective values, and messages from a saved definition and submitted answers in Node or the browser. It supports `Show`, `Hide`, `Require`, `UnRequire`, `Enable`, `Disable`, and `ShowMessage`, follows browser priority, shared-action, cascading, and undo rules, reports broken references and invalid or blocked actions, and does not mutate its inputs. (#25)
- **Condition enums and stable names**: exported `ConditionActionOption`, `ConditionMatchOn`, `TermOperator`, and `TargetOption` from the package root as runtime values and types. Added frozen name maps (`conditionActionNames`, `conditionMatchOnNames`, `termOperatorNames`, `targetOptionNames`), `ToName`/`FromName` helpers, and the `ConditionActionName`, `ConditionMatchOnName`, `TermOperatorName`, and `TargetOptionName` types. (#26)
- **Tests and documentation**: added focused tests for disabled condition actions, definition validation, the condition contract, condition enums and names, and the pure condition evaluator. Updated the README and documentation site for all new APIs and options.

### Changed

- `validateUserInputs()` now skips disabled fields in addition to hidden fields and fields inside hidden or collapsed Sections.
- Package-root exports now include the condition enums, enum name helpers and types, `validateDefinition()`, and `evaluateConditions()`.

## [2.1.0] - 2026-12-23

### Added

- **Section component**: group all rows below a Section until the next Section. Sections can be collapsible (with a collapsed-by-default option), repeatable in preview and render views (with a custom repeat label and optional maximum number of repeats), and include a help note in the property panel.
- **Section-aware behavior**: conditions can show or hide a Section, validation skips fields in hidden or collapsed Sections, and preview/render views keep section rows and multi-field columns in the correct layout.
- **Field presets**: built-in Contact Details, Address, and Appointment presets, plus custom presets through the new `fieldPresets` option. Presets appear in the component palette, support category and keyword filtering, and override built-in presets when they use the same `id`.
- **Condition actions**: Custom Function, Redirect, Focus Field, Send Webhook, and Show Result Screen. Redirect, Webhook, Show Result, and Custom Function actions can be overridden with `conditionActionHandlers`.
- **Builder options**: `cssVariables`, `customCss`, `customClass`, `conditionActionHandlers`, `fileUploadHandler`, `fieldPresets`, `validatePages`, and `onSubmit`.
- **Render view form submission**: the rendered form is wrapped in a `<form>` element. Submission validates user input, opens the first tab with an error, and passes serialized form data to `onSubmit`.
- **Multi-page navigation**: preview and render views show page progress and Back/Next controls when a form has multiple tabs. Moving forward validates the current page unless `validatePages` is false.
- **File Upload enhancements**: drag-and-drop dropzone, selected file list, file size and type validation, upload progress, and a custom `fileUploadHandler` option. File limits can be set with the `maxFileSizeMB` and `allowedFileTypes` data attributes and the standard `accept` attribute.
- **Public reload API**: `reloadFormDefinition()` loads a new `FormDefinition[]`, or an object with `formDefinition` and optional `conditions`, into the mounted builder without remounting it.
- **Theme and styling controls**: expanded CSS variables for builder chrome, inputs, property panels, mobile sheets and docks, and full dark theme styles. `data-sfb-theme` and `data-sfb-view` attributes are set on the builder root.
- **Documentation and release checks**: README reload documentation, changelog, production build tests, component tests for conditions, and `npm test` now runs both unit and production tests.

### Changed

- Conditions re-evaluate immediately on `input` and `change` events for input components, in addition to existing blur and component-specific handlers.
- Property updates from `RenderManager.setFieldUserData()` re-render the affected field through render versions instead of mutating a component instance directly.
- Preview and render rows use shared row and control styles so section content matches the builder layout.
- Condition summaries keep the IF field label after opening Preview.
- The demo Text component is shown under the Common category again.

### Fixed

- Fixed condition dropdowns showing `undefined` by setting explicit `labelField` and `valueField` values on selectors.
- Fixed the condition target dropdown resetting to an empty value by only mounting the selector when target options exist.
- Fixed the Conditions tab becoming blank after Preview by decrementing the mounted form count when a form is destroyed.
- Fixed sequential `FormBuilder` mounts reusing the first mount's state. Each mount now loads its own `formDefinition`, and builder state is reset when the last builder unmounts.
- Fixed the Clear action to trigger a field update instead of using stale component state.
- Fixed condition evaluation for Rich Text changes and added immediate evaluation for Number and other input components.
- Fixed `reloadFormDefinition()` state reset by clearing selected field, property panel, mobile panel, tab properties, condition result, collapsed sections, and loading a fresh `ConditionManager`.
