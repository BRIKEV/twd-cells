import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { API_BASE, findControl, resetApp, visit } from './support.js';
import fishTacos from './mocks/recipeFishTacos.json';

const savedNames = () =>
  JSON.parse(localStorage.getItem('_likedRecipes') ?? '[]').map(recipe => recipe.strMeal);

describe('Favorite recipes page', () => {
  beforeEach(async () => {
    await resetApp();
    await twd.mockRequest('recipe', {
      method: 'GET',
      url: `${API_BASE}/lookup.php?i=52819`,
      response: fishTacos,
    });
  });

  it('shows the empty state when there are no favorites', async () => {
    await visit('/favorite-recipes');

    twd.should(await screenDom.findByRole('heading', { name: 'Favorite recipes' }), 'be.visible');
    twd.should(await screenDom.findByText('No favorite recipes yet'), 'be.visible');
  });

  it('saves a favorite recipe and lists it', async () => {
    await visit('/recipe/52819');
    await userEvent.click(
      await findControl('button', { name: 'Add Cajun spiced fish tacos to favorites' }),
    );

    // The click goes through an Open Cells channel, and the app saves it
    await twd.waitFor(() => expect(savedNames()).to.deep.equal(['Cajun spiced fish tacos']));

    await userEvent.click(await findControl('link', { name: 'favorite recipes' }));
    twd.should(await screenDom.findByRole('heading', { name: 'Favorite recipes' }), 'be.visible');
    twd.should(
      await screenDom.findByRole('link', { name: 'Cajun spiced fish tacos' }),
      'be.visible',
    );
  });

  it('removes a recipe from the favorites', async () => {
    await visit('/recipe/52819');
    await userEvent.click(
      await findControl('button', { name: 'Add Cajun spiced fish tacos to favorites' }),
    );
    await twd.waitFor(() => expect(savedNames()).to.have.length(1));
    await visit('/favorite-recipes');

    await userEvent.click(
      await findControl('button', { name: 'Add Cajun spiced fish tacos to favorites' }),
    );

    twd.should(await screenDom.findByText('No favorite recipes yet'), 'be.visible');
    expect(savedNames()).to.deep.equal([]);
  });
});
