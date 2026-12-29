import { twd, within } from 'twd-js';
import { getCurrentRoute, publish } from '@open-cells/core';

export const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

/**
 * Navigate an Open Cells app, and wait until the page is the active one.
 *
 * Open Cells listens to the URL hash (`#!/...`), not to the History API that
 * `twd.visit()` uses. So we change the hash, like the links of the app do.
 */
export async function visit(path) {
  const hash = `#!${path}`;
  if (window.location.hash !== hash) {
    // The event comes later than the new hash, and until then Open Cells
    // still reports the previous route
    await new Promise(resolve => {
      window.addEventListener('hashchange', resolve, { once: true });
      window.location.hash = hash;
    });
  }
  await twd.waitFor(
    () => {
      const page = document.querySelector(`${getCurrentRoute().name}-page`);
      if (page?.getAttribute('state') !== 'active') {
        throw new Error(`${path} is not the active page yet`);
      }
    },
    { message: `the page ${path}`, timeout: 5000 },
  );
}

/**
 * Start a test with an app that remembers nothing.
 *
 * Open Cells keeps state in three places that outlive a test:
 * - the pages: it hides the old ones instead of removing them
 * - the channels: each one gives its last value to every new subscriber
 * - localStorage, where the app saves the favorites and the shopping list
 */
export async function resetApp() {
  twd.clearRequestMockRules();
  await visit('/not-found');
  window.$bridge.TemplateManager.removeTemplates('not-found', '__cross');
  publish('random-recipe', null);
  publish('categories', null);
  publish('liked-recipes', new Set());
  publish('ingredient-types', null);
  publish('shopping-list', null);
  localStorage.clear();
}

/**
 * Find a Material Web control by role and name.
 *
 * <md-outlined-button> and the others keep their real <button> or <a> inside
 * their Shadow DOM, and `screenDom` does not look there. This runs the same
 * Testing Library query inside each control of the active page.
 */
export function findControl(role, options) {
  return twd.waitFor(
    () => {
      const page = document.querySelector('[data-cells-page][state="active"]');
      const matches = [...page.querySelectorAll('*')]
        .filter(element => element.shadowRoot && element.localName.startsWith('md-'))
        .flatMap(element => within(element.shadowRoot).queryAllByRole(role, options));
      if (matches.length !== 1) {
        throw new Error(`${matches.length} controls with the role ${role}, expected 1`);
      }
      return matches[0];
    },
    { message: `a ${role} named ${options?.name}` },
  );
}

/** Testing Library queries inside the Shadow DOM of one of our components. */
export async function findComponent(tag) {
  const element = await twd.waitFor(
    () => {
      const found = document.querySelector(`[data-cells-page][state="active"] ${tag}`);
      if (!found?.shadowRoot) {
        throw new Error(`<${tag}> is not rendered yet`);
      }
      return found;
    },
    { message: `<${tag}>` },
  );
  return within(element.shadowRoot);
}
