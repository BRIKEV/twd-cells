import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { API_BASE, findControl, resetApp, visit } from './support.js';
import beefRecipes from './mocks/beefRecipes.json';
import categories from './mocks/categories.json';
import lambBurgers from './mocks/recipeLambBurgers.json';

describe('Category page', () => {
  beforeEach(async () => {
    await resetApp();
    await twd.mockRequest('categories', {
      method: 'GET',
      url: `${API_BASE}/categories.php`,
      response: categories,
    });
  });

  it('opens a category from the home page and lists its recipes', async () => {
    await twd.mockRequest('randomRecipe', {
      method: 'GET',
      url: `${API_BASE}/random.php`,
      response: lambBurgers,
    });
    await twd.mockRequest('beefRecipes', {
      method: 'GET',
      url: `${API_BASE}/filter.php?c=Beef`,
      response: beefRecipes,
    });

    await visit('/');
    await userEvent.click(await screenDom.findByText('Beef'));

    twd.should(await screenDom.findByRole('heading', { name: 'Beef' }), 'be.visible');
    twd.should(await screenDom.findByRole('link', { name: 'Beef and Mustard Pie' }), 'be.visible');
    twd.should(
      await screenDom.findByRole('link', { name: 'Beef and Broccoli Stir-Fry' }),
      'be.visible',
    );
    await twd.url().should('contain.url', '#!/category/beef');
  });

  it('says so when the recipes cannot be loaded, and tries again', async () => {
    await twd.mockRequest('beefRecipes', {
      method: 'GET',
      url: `${API_BASE}/filter.php?c=Beef`,
      response: null,
      status: 500,
    });

    await visit('/category/beef');
    twd.should(await screenDom.findByRole('alert'), 'have.text', 'We could not load the recipes.');

    await twd.mockRequest('beefRecipes', {
      method: 'GET',
      url: `${API_BASE}/filter.php?c=Beef`,
      response: beefRecipes,
    });
    await userEvent.click(await findControl('button', { name: 'Try again' }));

    await screenDom.findByRole('link', { name: 'Beef and Mustard Pie' });
    expect(screenDom.queryByRole('alert')).to.equal(null);
  });
});
