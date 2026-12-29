# TWD Project Patterns

## Project Configuration

- **Framework**: Lit 3 + Open Cells (`@open-cells/core`)
- **Vite base path**: /
- **Dev server port**: 5173
- **App URL**: http://localhost:5173
- **Dev command**: npm run dev
- **Default branch**: main
- **Entry point**: src/components/app-index.ts (`<app-index id="app-content">` in index.html)
- **Public folder**: public
- **Test location**: src/twd-tests/ (plain JS, `*.twd.test.js`)
- **Type-check command**: npm run type-check
- **Test lint**: npm run lint:twd
- **Closing run**: full suite

TWD is wired through the `twd()` Vite plugin in `vite.config.ts` (`rootSelector: '#app-content'`). There is no TWD code in `index.html` or in the app. Coverage instrumentation is opt-in with `npm run dev:ci` (`COVERAGE=true`).

### Runner Commands

twd-cli drives its own headless browser and starts the app from `webServer.command` in `twd.config.json` (`npm run dev:ci -- --strictPort`) when http://localhost:5173 is not already answering.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should render the list"
npx twd-cli run --test "should create" --test "should show the error"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should render the list"
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```javascript
import { twd, userEvent, screenDom, within, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { API_BASE, findComponent, findControl, resetApp, visit } from './support.js';
import lambBurgers from './mocks/recipeLambBurgers.json';
```

## Visit Paths

Open Cells routes by URL hash (`#!/...`), not the History API. Use `visit()` from `src/twd-tests/support.js`, not `twd.visit()`. It waits until the page is active.

```javascript
await visit('/');
await visit('/category/beef');
await visit('/recipe/53010');
```

## Standard beforeEach

```javascript
beforeEach(async () => {
  await resetApp();
});
```

Open Cells keeps visited pages in the DOM and the last value of each channel in memory. `resetApp()` clears both, plus the mock rules and `localStorage`. A new channel must be added to it.

Mock after `resetApp()` and before `visit()`.

## Queries and Shadow DOM

- Pages (`home-page`, `recipe-page`, ...) render in light DOM (`createRenderRoot` returns `this`): use `screenDom`.
- Material Web controls keep their `<button>`, `<a>` or `<input>` in their Shadow DOM: use `findControl(role, { name })`.
- `<servings-stepper>` and `<aisle-tabs>` have a Shadow DOM: use `await findComponent('aisle-tabs')` and query the result.
- `<app-index>` and `<page-layout>` have a Shadow DOM: use `within(element.shadowRoot)`.

The previous page stays in the DOM, hidden: `findByText` can match it, `findByRole` does not. `userEvent.clear()` fails inside a Shadow DOM: use `userEvent.type` with `initialSelectionStart` and `initialSelectionEnd`.

Material Web changes `selected` after the click event. Listen to `change` in the app, not to `click`.

## API Service Types

API calls live in `src/components/meals.ts` (TheMealDB, base URL in `src/config/app.config.js`). Mocks are in `src/twd-tests/mocks/`, taken from real responses, with local images. An id that does not exist answers 200 with `{ "meals": null }`.

## Contract Validation

`twd.config.json` validates the mocks against `contracts/themealdb-3.0.json` in strict `error` mode: a mock response that does not match the spec fails the run. Status 500 is not in the spec, so error mocks give a warning.

## CSS / Component Library

- **Library**: Material Web (`@material/web`)
- **Docs**: https://material-web.dev/

Colors are custom properties in `src/css/colors.css`. They cross the Shadow DOM, so components do not declare them again.

Icons come from a subset font. To use a new one, download the font again with the URL in `src/css/fonts.css`.
