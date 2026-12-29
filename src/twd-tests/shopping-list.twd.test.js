import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { API_BASE, findComponent, findControl, resetApp, visit } from './support.js';
import ingredients from './mocks/ingredients.json';
import lambBurgers from './mocks/recipeLambBurgers.json';

const savedList = () => JSON.parse(localStorage.getItem('_shoppingList'));

/** The text of each item, such as "Lamb Mince 500g" */
const listedItems = () =>
  [...document.querySelectorAll('.shopping-item')].map(item =>
    [...item.querySelectorAll('.shopping-name, .shopping-quantity')]
      .map(part => part.textContent)
      .join(' '),
  );

/** `userEvent.clear` cannot focus an input inside a Shadow DOM, so type over the old text */
const replaceText = (input, text) =>
  userEvent.type(input, text, {
    initialSelectionStart: 0,
    initialSelectionEnd: input.value.length,
  });

const openList = async () => {
  await visit('/recipe/53010');
  await userEvent.click(await findControl('button', { name: 'Shopping list' }));
  await screenDom.findByRole('heading', { name: 'Shopping list' });
};

describe('Shopping list', () => {
  beforeEach(async () => {
    await resetApp();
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
  });

  it('builds the list from a recipe and recalculates it for more servings', async () => {
    await openList();
    expect(listedItems()).to.include('Lamb Mince 500g');

    const stepper = await findComponent('servings-stepper');
    await userEvent.click(await stepper.findByRole('button', { name: 'More servings' }));
    await userEvent.click(await stepper.findByRole('button', { name: 'More servings' }));

    twd.should(await screenDom.findByText('750g'), 'be.visible');
    expect(listedItems()).to.include.members([
      'Lamb Mince 750g',
      'Cumin 1½ tsp',
      'Bun 6',
      'Olive Oil For frying',
    ]);

    await userEvent.click(await stepper.findByRole('button', { name: 'Fewer servings' }));
    twd.should(await screenDom.findByText('625g'), 'be.visible');
    expect(savedList().servings).to.equal(5);
  });

  it('ticks the items off, aisle by aisle', async () => {
    await openList();
    const tabs = await findComponent('aisle-tabs');

    await userEvent.click(await tabs.findByRole('tab', { name: 'Produce, 3 left' }));
    expect(listedItems()).to.deep.equal(['Garlic 1 clove finely chopped', 'Cucumber Grated', 'Mint 2 tbs']);
    await userEvent.click(await findControl('checkbox', { name: 'Garlic' }));
    await userEvent.click(await findControl('checkbox', { name: 'Cucumber' }));
    await userEvent.click(await findControl('checkbox', { name: 'Mint' }));
    await tabs.findByRole('tab', { name: 'Produce, 0 left' });

    await userEvent.click(await tabs.findByRole('tab', { name: 'Meat and fish, 1 left' }));
    await userEvent.click(await findControl('checkbox', { name: 'Lamb Mince' }));

    twd.should(await screenDom.findByText('4 of 11 in the basket'), 'be.visible');
    await userEvent.click(await tabs.findByRole('tab', { name: 'All, 7 left' }));
    expect(listedItems()).to.have.length(11);
  });

  it('checks an extra item before adding it to its aisle', async () => {
    await openList();
    const name = await findControl('textbox', { name: 'Item' });
    const quantity = await findControl('textbox', { name: 'Quantity' });

    await userEvent.type(name, 'garlic');
    await userEvent.type(quantity, 'some');
    await userEvent.click(await findControl('button', { name: 'Add to the list' }));
    await findControl('textbox', { name: 'Item', description: 'garlic is already on the list' });
    await findControl('textbox', {
      name: 'Quantity',
      description: 'Start with a number, such as 6 or 500g',
    });

    await replaceText(name, 'Tomatoes');
    await replaceText(quantity, '3');
    await userEvent.click(await findControl('button', { name: 'Add to the list' }));

    twd.should(await screenDom.findByText('Tomatoes added to Produce'), 'be.visible');
    const tabs = await findComponent('aisle-tabs');
    await userEvent.click(await tabs.findByRole('tab', { name: 'Produce, 4 left' }));
    expect(listedItems()).to.include('Tomatoes 3');
    expect(savedList().items.at(-1)).to.deep.equal({
      name: 'Tomatoes',
      measure: '3',
      done: false,
      extra: true,
    });
  });

  it('keeps the list usable when it cannot be sorted by aisle', async () => {
    await twd.mockRequest('ingredients', {
      method: 'GET',
      url: `${API_BASE}/list.php?i=list`,
      response: null,
      status: 500,
    });

    await openList();
    twd.should(
      await screenDom.findByRole('alert'),
      'have.text',
      'We could not sort the list by aisle.',
    );
    await userEvent.click(await findControl('checkbox', { name: 'Lamb Mince' }));
    twd.should(await screenDom.findByText('1 of 11 in the basket'), 'be.visible');

    await twd.mockRequest('ingredients', {
      method: 'GET',
      url: `${API_BASE}/list.php?i=list`,
      response: ingredients,
    });
    await userEvent.click(await findControl('button', { name: 'Try again' }));

    const tabs = await findComponent('aisle-tabs');
    await userEvent.click(await tabs.findByRole('tab', { name: 'Meat and fish, 0 left' }));
    expect(listedItems()).to.deep.equal(['Lamb Mince 500g']);
  });
});
