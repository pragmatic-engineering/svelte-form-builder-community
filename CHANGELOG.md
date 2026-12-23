# Changelog

All notable changes to this project are documented in this file.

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
