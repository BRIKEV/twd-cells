import { LitElement, css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import '@material/web/icon/icon.js';

export type AisleTab = { name: string; left: number };

/**
 * Tabs with the number of items left in each aisle. Arrow keys move between
 * them. Tells its parent with an `aisle-change` event.
 */
@customElement('aisle-tabs')
export class AisleTabs extends LitElement {
  static styles = css`
    [role='tablist'] {
      display: flex;
      flex-wrap: wrap;
      gap: 0;
      border-bottom: 1px solid var(--hairline);
    }
    button {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      min-height: 3rem;
      padding: 0 0.4rem;
      border: 0;
      border-bottom: 3px solid transparent;
      margin-bottom: -1px;
      background: none;
      color: var(--on-surface-variant);
      font: inherit;
      font-size: 0.9375rem;
      font-weight: 600;
      cursor: pointer;
    }
    button:hover {
      color: var(--primary);
    }
    button[aria-selected='true'] {
      border-color: var(--accent);
      color: var(--primary-strong);
    }
    button:focus-visible {
      outline: 3px solid var(--accent);
      outline-offset: -3px;
    }
    .left {
      display: grid;
      place-items: center;
      min-width: 1.5rem;
      height: 1.5rem;
      border-radius: 0.75rem;
      background: var(--surface-container-highest);
      color: var(--on-surface);
      font-size: 0.8125rem;
      font-variant-numeric: tabular-nums;
    }
    .left.none {
      background: var(--done);
      color: var(--surface);
    }
    md-icon {
      font-size: 1rem;
      width: 1rem;
      height: 1rem;
    }
  `;

  @property({ attribute: false })
  tabs: AisleTab[] = [];

  @property()
  selected = '';

  render() {
    return html`
      <div role="tablist" aria-label="Aisles" @keydown="${this._onKeydown}">
        ${this.tabs.map(
          ({ name, left }) => html`
            <button
              role="tab"
              aria-selected="${name === this.selected}"
              aria-label="${name}, ${left} left"
              tabindex="${name === this.selected ? nothing : -1}"
              @click="${() => this._select(name)}"
            >
              ${name}
              <span class="left ${left ? '' : 'none'}">
                ${left || html`<md-icon>check</md-icon>`}
              </span>
            </button>
          `,
        )}
      </div>
    `;
  }

  private _select(name: string) {
    this.dispatchEvent(new CustomEvent('aisle-change', { detail: name }));
  }

  private async _onKeydown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const index = this.tabs.findIndex(({ name }) => name === this.selected);
    this._select(this.tabs[(index + step + this.tabs.length) % this.tabs.length].name);
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }
}
