import { html, nothing } from 'lit';
import '@material/web/button/outlined-button.js';

/** Message for something that could not be loaded, with a button to ask again. */
export const loadErrorTpl = (message: string, retry?: () => void) => html`
  <div class="load-error">
    <p role="alert">${message}</p>
    ${retry
      ? html`<md-outlined-button @click="${retry}">Try again</md-outlined-button>`
      : nothing}
  </div>
`;
