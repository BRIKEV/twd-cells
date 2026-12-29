import { css } from 'lit';

export const styles = css`
  :host {
    box-sizing: border-box;
    background-color: var(--surface);
    color: var(--on-surface);
    overflow: hidden;
  }

  .scroller {
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 2.5rem 0 5rem;
  }

  .region {
    display: flex;
    flex-direction: column;
    position: relative;
  }

  .zone {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 0 1rem;
    box-sizing: border-box;
  }

  .footer {
    background-color: var(--footer);
    color: var(--on-footer);
  }

  .footer-content {
    width: 100%;
    padding: 2rem 0;
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  .footer p {
    margin: 0;
  }

  a {
    color: var(--footer-link);
  }
  a:focus-visible {
    outline: 3px solid var(--footer-link);
    outline-offset: 3px;
  }

  /* 768px */
  @media (min-width: 48rem) {
    .footer-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
    }
  }

  /* 1024px */
  @media (min-width: 60rem) {
    .zone {
      max-width: 58rem;
      margin: 0 auto;
    }

    .footer-content {
      max-width: 58rem;
      margin: 0 auto;
    }
  }

  /* 1440px */
  @media (min-width: 90rem) {
    .zone {
      max-width: 71.5rem;
    }

    .footer-content {
      max-width: 71.5rem;
    }
  }
`;
