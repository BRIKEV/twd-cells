import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import '@material/web/icon/icon.js';

/**
 * Two buttons around a number. Tells its parent with a `servings-change` event.
 */
@customElement('servings-stepper')
export class ServingsStepper extends LitElement {
  static styles = css`
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }
    button {
      display: grid;
      place-items: center;
      width: 3rem;
      height: 3rem;
      border: 0;
      border-radius: 0.25rem;
      background: var(--primary);
      color: var(--surface);
      cursor: pointer;
    }
    button:hover:not(:disabled) {
      background: var(--primary-strong);
    }
    button:disabled {
      background: var(--surface-container-highest);
      color: var(--on-surface-variant);
      cursor: not-allowed;
    }
    button:focus-visible {
      outline: 3px solid var(--accent);
      outline-offset: 3px;
    }
    output {
      min-width: 4rem;
      text-align: center;
      font-size: 2.5rem;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
  `;

  @property({ type: Number })
  value = 1;

  @property({ type: Number })
  min = 1;

  @property({ type: Number })
  max = 12;

  render() {
    return html`
      <button
        aria-label="Fewer servings"
        ?disabled="${this.value <= this.min}"
        @click="${() => this._change(-1)}"
      >
        <md-icon>remove</md-icon>
      </button>
      <output aria-label="Servings">${this.value}</output>
      <button
        aria-label="More servings"
        ?disabled="${this.value >= this.max}"
        @click="${() => this._change(1)}"
      >
        <md-icon>add</md-icon>
      </button>
    `;
  }

  private _change(step: number) {
    this.dispatchEvent(new CustomEvent('servings-change', { detail: this.value + step }));
  }
}
