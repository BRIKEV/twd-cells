import { twd, userEvent, screenDom, within, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { resetApp, visit } from './support.js';

describe('App shell', () => {
  beforeEach(async () => {
    await resetApp();
  });

  it('shows a message for a page that does not exist', async () => {
    await visit('/not-found');

    twd.should(await screenDom.findByRole('heading', { name: 'Page not found' }), 'be.visible');
  });

  it('turns dark mode on and off', async () => {
    // Two levels of Shadow DOM: the header of <app-index>, then the Material button
    const header = document.querySelector('app-index').shadowRoot;
    const toggle = within(header.querySelector('md-outlined-icon-button').shadowRoot);
    const background = () => getComputedStyle(document.body).backgroundColor;

    await userEvent.click(await toggle.findByRole('button', { name: 'Dark Mode' }));
    expect(background()).to.equal('rgb(10, 26, 44)');

    await userEvent.click(await toggle.findByRole('button', { name: 'Dark Mode' }));
    expect(background()).to.equal('rgb(255, 255, 255)');
  });
});
