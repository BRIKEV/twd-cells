# TWD + Open Cells: a mini tutorial

A small recipes app built with [Open Cells](https://www.opencells.dev/) and [Lit](https://lit.dev/) web components, and tested with [TWD (Test While Developing)](https://twd.dev/). Use it to see what TWD gives you, one step at a time.

![TWD sidebar running in-browser tests in an Open Cells recipes app: a test builds a shopping list from a burger recipe and changes the servings, and then all the tests run](docs/twd-sidebar.gif)

Those are real tests, clicking through the real app in the browser. Open a recipe and choose **Shopping list** to turn it into a list you can take to the shop.

![An Open Cells shopping list tested with TWD: items are ticked off in the Produce tab and then in the Meat and fish tab](docs/shopping-list.gif)

The recipes come from [TheMealDB](https://www.themealdb.com/), a public API, but TWD mocks every request the tests make.

> This is an unofficial example. It is not affiliated with BBVA or with the Open Cells project.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [2. Read a test](#2-read-a-test) | Mock the API, use the page, check the result |
| [3. Test an Open Cells app](#3-test-an-open-cells-app) | Hash routes, Shadow DOM and state that survives between tests |
| [4. Run them headlessly](#4-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [5. Contract testing](#5-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [6. Code coverage](#6-code-coverage) | Which lines your tests never reach |
| [7. Video of a test](#7-video-of-a-test) | A clip for whoever reviews your pull request |
| [8. All of it in CI](#8-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The TWD sidebar is on the left.

There is no server to start: the app reads the recipes from the public API.

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-tests/recipe.twd.test.js`](src/twd-tests/recipe.twd.test.js) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), and it only runs in the dev server:

```ts
twd({
  testFilePattern: '/**/*.twd.test.js',
  search: true, // filter box
  pace: true, // speed selector
  rootSelector: '#app-content',
}),
```

`rootSelector` is the main node of the Open Cells app: the queries of the tests look for elements inside it.

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `shopping-list.twd.test.js`:

```js
it('builds the list from a recipe and recalculates it for more servings', async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest('recipe', {
    method: 'GET',
    url: `${API_BASE}/lookup.php?i=53010`,
    response: lambBurgers,
  });
  await twd.mockRequest('ingredients', {
    method: 'GET',
    url: `${API_BASE}/list.php?i=list`,
    response: ingredients,
  });

  // 2. Use the page as a person would
  await visit('/recipe/53010');
  await userEvent.click(await findControl('button', { name: 'Shopping list' }));
  const stepper = await findComponent('servings-stepper');
  await userEvent.click(await stepper.findByRole('button', { name: 'More servings' }));

  // 3. Check what happened
  twd.should(await screenDom.findByText('625g'), 'be.visible');
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

A `beforeEach` runs `resetApp` first. `resetApp`, `visit`, `findControl` and `findComponent` are small helpers in [`src/twd-tests/support.js`](src/twd-tests/support.js). The next step explains them.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Test an Open Cells app

### `visit`: routes in the hash

In most apps you open a page with `twd.visit('/path')`, which uses the History API. This app has its routes in the hash (`#!/recipe/52819`), so `visit` changes `location.hash`, as the links of the app do. Then it waits for the `hashchange` event and until Open Cells marks the page as active: each page loads its code the first time you open it.

### `findControl` and `findComponent`: inside the Shadow DOM

`screenDom`, the usual way to query in TWD, does not look inside a Shadow DOM. Here is what that means for each part of the app:

| Part | Where it renders | Query |
|---|---|---|
| Pages, such as `<recipe-page>` | Light DOM: `createRenderRoot()` returns the element | `screenDom` |
| Material Web controls, such as `<md-outlined-button>` | Shadow DOM, with the real `<button>` or `<a>` inside | `findControl('button', { name })` |
| Our components, `<servings-stepper>` and `<aisle-tabs>` | Shadow DOM, with their buttons inside | `findComponent('aisle-tabs')`, then `tabs.findByRole` |
| The header, in `<app-index>` | Shadow DOM | `within(element.shadowRoot)` |

`findControl` runs the same Testing Library query inside each Material control of the active page. `findComponent` waits for one component and gives you the queries for its Shadow DOM. `within` comes from `twd-js` and works with any web component:

```js
const header = document.querySelector('app-index').shadowRoot;
const toggle = within(header.querySelector('md-outlined-icon-button').shadowRoot);
await userEvent.click(await toggle.findByRole('button', { name: 'Dark Mode' }));
```

Two details to know. The previous page stays in the DOM, hidden, so `findByText('500g')` can match both the recipe and its shopping list: `findByRole` skips what is hidden. And `userEvent.clear()` cannot focus an input inside a Shadow DOM, so [the form test](src/twd-tests/shopping-list.twd.test.js) types over the old text instead.

### `resetApp`: state that survives a test

Tests run one after another in the same page, and Open Cells remembers things on purpose:

- **Pages.** When you leave a page, it hides it and keeps it in the DOM. `<recipe-page>` is always kept, and opening the same recipe again does not send a request.
- **Channels.** A channel gives its last value to every new subscriber. The categories are requested once and then read from their channel, and so is the shopping list.
- **`localStorage`.** The app saves the favorites and the shopping list there.

`resetApp` runs in `beforeEach` and clears the three:

```js
await visit('/not-found');
window.$bridge.TemplateManager.removeTemplates('not-found', '__cross');
publish('random-recipe', null);
publish('categories', null);
publish('liked-recipes', new Set());
publish('ingredient-types', null);
publish('shopping-list', null);
localStorage.clear();
```

It also makes the first load harmless. The home page requests its recipes when the app starts, before any test can mock them. Removing that page drops the answer, and the next visit asks again, now with mocks.

### A bug a real click found

The favorite buttons used to read `event.target.selected` in a `click` listener. Material Web changes `selected` just after the click event, so the listener saw the old value and saved nothing. An earlier version of the test set `selected` by hand before the click and hid the problem. The app now listens to `change`, and the test only clicks.

## 4. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "aisle by aisle"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser:

```sh
npm run lint:twd
```

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/themealdb-3.0.json`](contracts/themealdb-3.0.json). TheMealDB does not publish an OpenAPI spec, so this one was written from its real responses and covers the endpoints the app uses.

Try it. In [`src/twd-tests/mocks/recipeLambBurgers.json`](src/twd-tests/mocks/recipeLambBurgers.json), turn the id into a number. The API sends it as text:

```diff
- "idMeal": "53010",
+ "idMeal": 53010,
  "strMeal": "Lamb Tzatziki Burgers",
```

Run `npm run test:ci` again. The tests still pass, but the run now fails, with one error for each mock that uses the file. This is one of them:

```
MOCK ✗ GET /lookup.php (200) — mock "recipe" — in "Recipe page > shows a recipe with its ingredients and instructions"
  → response.meals[0].idMeal: expected string, got number
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/themealdb-3.0.json",
    "baseUrl": "https://www.themealdb.com/api/json/v1/1",
    "mode": "error",
    "strict": true
  }
]
```

You will also see warnings (⚠) for responses the spec does not describe, such as the 500 of the error tests. They don't fail the run.

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

If `npm run dev` is still running, stop it first. `twd-cli` would use that server, which has no coverage turned on.

Look at the uncovered lines rather than the total. In `category-page.ts` they show that no test marks a favorite from the list: a good first one to write yourself.

If you cannot change the build of your app, [this note](docs/coverage-without-build-config.md) sketches how coverage could work without a Vite plugin.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
npx twd-cli run --record --test "aisle by aisle"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#1](https://github.com/BRIKEV/twd-cells/pull/1), which adds a shopping list to the app.

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`twd.yml`](.github/workflows/twd.yml) | Pushes and pull requests to `main` | Lints and runs the tests, comments the contract report on the pull request, prints the coverage and uploads it as a page |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
public/                  # Fonts and favicon
src/
├── components/          # <app-index>, <page-layout>, the error message, the shopping list and the API client
├── config/              # API address
├── css/                 # Styles of the pages, which render in light DOM
├── pages/               # One web component per route
├── router/              # Open Cells routes
└── twd-tests/           # TWD tests, their helpers and their mocks
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds for production, without TWD or its service worker |
| `npm run preview` | Builds and serves the production version |
| `npm run type-check` | Type-checks the project |

## Learn more

- [TWD documentation](https://twd.dev/)
- [Open Cells documentation](https://www.opencells.dev/docs/index.html)
- The same idea in other frameworks: [Hybrids](https://github.com/BRIKEV/twd-hybrids-example), [VanJS](https://github.com/BRIKEV/twd-vanjs-example), [Vue](https://github.com/BRIKEV/twd-vue-example) and [Solid](https://github.com/BRIKEV/twd-solid-example)
