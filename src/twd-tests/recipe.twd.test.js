import { twd, userEvent, screenDom } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { API_BASE, findControl, resetApp, visit } from './support.js';
import lambBurgers from './mocks/recipeLambBurgers.json';

describe('Recipe page', () => {
  beforeEach(async () => {
    await resetApp();
  });

  it('shows a recipe with its ingredients and instructions', async () => {
    await twd.mockRequest('recipe', {
      method: 'GET',
      url: `${API_BASE}/lookup.php?i=53010`,
      response: lambBurgers,
    });

    await visit('/recipe/53010');

    twd.should(
      await screenDom.findByRole('heading', { name: 'Lamb Tzatziki Burgers' }),
      'be.visible',
    );
    twd.should(await screenDom.findByText('Lamb Mince'), 'be.visible');
    twd.should(await screenDom.findByText('500g'), 'be.visible');
    twd.should(await screenDom.findByText(/Tip the bulghar into a pan/), 'be.visible');
  });

  it('says so when the recipe does not exist', async () => {
    // The API answers 200 with null, not 404
    await twd.mockRequest('recipe', {
      method: 'GET',
      url: `${API_BASE}/lookup.php?i=1`,
      response: { meals: null },
    });

    await visit('/recipe/1');

    twd.should(await screenDom.findByRole('alert'), 'have.text', 'This recipe does not exist.');
  });

  it('tries again after a failure', async () => {
    await twd.mockRequest('recipe', {
      method: 'GET',
      url: `${API_BASE}/lookup.php?i=53010`,
      response: null,
      status: 500,
    });

    await visit('/recipe/53010');
    twd.should(await screenDom.findByRole('alert'), 'have.text', 'We could not load this recipe.');

    await twd.mockRequest('recipe', {
      method: 'GET',
      url: `${API_BASE}/lookup.php?i=53010`,
      response: lambBurgers,
    });
    await userEvent.click(await findControl('button', { name: 'Try again' }));

    twd.should(
      await screenDom.findByRole('heading', { name: 'Lamb Tzatziki Burgers' }),
      'be.visible',
    );
  });
});
