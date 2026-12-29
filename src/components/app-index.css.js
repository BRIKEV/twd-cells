import { css } from 'lit';

export const styles = css`
  :host {
    /* icon-button */
    --md-outlined-icon-button-hover-state-layer-color: var(--surface-container-highest);
    --md-outlined-icon-button-pressed-state-layer-color: var(--surface-container-highest);
    --md-outlined-icon-button-hover-state-layer-opacity: 0.3;

    --md-outlined-icon-button-outline-color: var(--outline);
    --md-outlined-icon-button-pressed-outline-color: var(--on-surface-variant);

    --md-outlined-icon-button-icon-color: var(--primary);
    --md-outlined-icon-button-focus-icon-color: var(--on-surface-variant);
    --md-outlined-icon-button-hover-icon-color: var(--on-surface-variant);
    --md-outlined-icon-button-pressed-icon-color: var(--on-surface-variant);

    display: flex;
    flex-direction: column;
    height: 100%;
    box-sizing: border-box;
  }

  header {
    position: relative;
    z-index: 1;
    width: 100%;
    background-color: var(--surface);
    color: var(--primary);
    padding: 0 1rem;
    box-sizing: border-box;
  }

  .header-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: relative;
    padding: 1rem 0;
  }

  .header-content::after {
    content: '';
    width: 100%;
    height: 2.75rem;
    background: linear-gradient(0deg, transparent 0%, var(--header-gradient) 100%);
    position: absolute;
    bottom: -1.5rem;
    left: 0;
    z-index: 1;
  }

  .header-content > * {
    position: relative;
    z-index: 2;
  }

  .header-logo {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  h1 {
    margin: 0;
    font-size: 1.375rem;
    line-height: 1.5rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  .header-logo md-icon {
    color: var(--accent);
  }

  .header-list {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 1.5rem 0 auto;
    font-weight: 600;
  }

  a {
    text-decoration: none;
    color: var(--primary-strong);
  }
  a:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  main {
    flex: 1;
    position: relative;
    overflow: hidden;
  }

  main ::slotted(*) {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: var(--surface);
  }

  /* 1024px */
  @media (min-width: 64rem) {
    header {
      display: flex;
      flex-direction: column;
      justify-content: center;
      max-width: 58rem;
      height: 8rem;
      margin: 0 auto;
      will-change: height;
      transition: height 0.1s ease-in-out;
    }
    header.scrolled {
      height: 5rem;
    }
  }

  /* 1440px */
  @media (min-width: 90rem) {
    header {
      max-width: 71.5rem;
    }
  }
`;
