import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { API_BASE, findControl, resetApp, visit } from './support.js';
import categories from './mocks/categories.json';
import lambBurgers from './mocks/recipeLambBurgers.json';

describe('Home page', () => {
  beforeEach(async () => {
    await resetApp();
  });

  it('shows the daily special and the categories in alphabetical order', async () => {
    await twd.mockRequest('randomRecipe', {
      method: 'GET',
      url: `${API_BASE}/random.php`,
      response: lambBurgers,
    });
    await twd.mockRequest('categories', {
      method: 'GET',
      url: `${API_BASE}/categories.php`,
      response: categories,
    });

    await visit('/');

    twd.should(
      await screenDom.findByRole('heading', { name: /Welcome to Cells Recipes/ }),
      'be.visible',
    );
    twd.should(await screenDom.findByRole('link', { name: 'Lamb Tzatziki Burgers' }), 'be.visible');
    await screenDom.findByText('Beef');
    const names = [...document.querySelectorAll('home-page md-list-item p')].map(
      item => item.textContent,
    );
    expect(names).to.deep.equal(['Beef', 'Chicken', 'Dessert', 'Lamb', 'Seafood', 'Vegetarian']);
  });

  it('says so when the categories cannot be loaded, and tries again', async () => {
    await twd.mockRequest('randomRecipe', {
      method: 'GET',
      url: `${API_BASE}/random.php`,
      response: lambBurgers,
    });
    await twd.mockRequest('categories', {
      method: 'GET',
      url: `${API_BASE}/categories.php`,
      response: null,
      status: 500,
    });

    await visit('/');
    twd.should(await screenDom.findByRole('alert'), 'have.text', 'We could not load the categories.');

    await twd.mockRequest('categories', {
      method: 'GET',
      url: `${API_BASE}/categories.php`,
      response: categories,
    });
    await userEvent.click(await findControl('button', { name: 'Try again' }));

    twd.should(await screenDom.findByText('Vegetarian'), 'be.visible');
    expect(screenDom.queryByRole('alert')).to.equal(null);
  });
});
