import { html, LitElement, nothing } from 'lit';
import { PageController } from '@open-cells/page-controller';
import { PageTransitionsMixin } from '@open-cells/page-transitions';
import { customElement, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/checkbox/checkbox.js';
import '@material/web/icon/icon.js';
import '@material/web/textfield/outlined-text-field.js';
import type { MdOutlinedTextField } from '@material/web/textfield/outlined-text-field.js';
import { getIngredientsList } from '../../components/meals.js';
import {
  AISLES,
  aisleOf,
  IngredientTypes,
  quantityOf,
  RECIPE_SERVINGS,
  ShoppingItem,
  ShoppingList,
} from '../../components/shopping-list.js';
import '../../components/aisle-tabs.js';
import '../../components/servings-stepper.js';
import { loadErrorTpl } from '../../components/load-error.js';
import '../../components/page-layout.js';
import { PageLayout } from '../../components/page-layout.js';

const ALL = 'All';

// @ts-ignore
@customElement('shopping-list-page')
export class ShoppingListPage extends PageTransitionsMixin(LitElement) {
  pageController = new PageController(this);

  private _layout: PageLayout | null = null;

  protected createRenderRoot(): HTMLElement | DocumentFragment {
    // @ts-ignore
    return this;
  }

  @state()
  protected _list: ShoppingList | null = null;

  @state()
  protected _types: IngredientTypes | null = null;

  @state()
  protected _typesFailed = false;

  @state()
  protected _aisle = ALL;

  @state()
  protected _errors: { name?: string; quantity?: string } = {};

  @state()
  protected _added = '';

  connectedCallback() {
    super.connectedCallback();

    this.pageController.subscribe('shopping-list', (data: ShoppingList | null) => {
      if (data?.recipeId !== this._list?.recipeId) {
        this._aisle = ALL;
        this._errors = {};
        this._added = '';
      }
      this._list = data;
    });
    this.pageController.subscribe('ingredient-types', (data: IngredientTypes | null) => {
      this._types = data;
    });
  }

  disconnectedCallback() {
    this.pageController.unsubscribe('shopping-list');
    this.pageController.unsubscribe('ingredient-types');
    super.disconnectedCallback();
  }

  firstUpdated(props: any) {
    super.firstUpdated?.(props);

    this._layout = this.querySelector('page-layout');
    if (!this._types) {
      this._loadTypes();
    }
  }

  async _loadTypes() {
    this._typesFailed = false;
    const ingredients = (await getIngredientsList())?.meals;
    if (!this.isConnected) {
      return;
    }
    this._typesFailed = !ingredients;
    if (ingredients) {
      this.pageController.publish(
        'ingredient-types',
        new Map(
          ingredients.map(({ strIngredient, strType }: Ingredient) => [
            strIngredient.toLowerCase(),
            strType,
          ]),
        ),
      );
    }
  }

  render() {
    return html`
      <page-layout>
        <div class="page-header">
          ${this._list
            ? html`
                <md-outlined-button
                  aria-label="Back to the recipe"
                  href="#!/recipe/${this._list.recipeId}"
                >
                  <md-icon filled slot="icon">arrow_back</md-icon>
                  <span class="md-outlined-button-text">Back to the</span> recipe
                </md-outlined-button>
              `
            : html`
                <md-outlined-button aria-label="Back to home" href="#!/">
                  <md-icon filled slot="icon">arrow_back</md-icon>
                  <span class="md-outlined-button-text">Back to</span> home
                </md-outlined-button>
              `}
          <h2>Shopping list</h2>
        </div>
        ${this._list ? this._listTpl(this._list) : this._emptyTpl}
      </page-layout>
    `;
  }

  get _emptyTpl() {
    return html`
      <p class="shopping-empty">
        Your list is empty. Open a recipe and choose <strong>Shopping list</strong>.
      </p>
    `;
  }

  _listTpl({ recipeName, servings, items }: ShoppingList) {
    const done = items.filter(item => item.done).length;
    return html`
      <p class="shopping-recipe">For ${recipeName}</p>
      <div class="shopping">
        <section class="shopping-items" aria-label="Items">
          <div class="shopping-progress">
            <p role="status">
              ${done === items.length
                ? 'You have everything. Time to cook!'
                : `${done} of ${items.length} in the basket`}
            </p>
            <progress
              aria-label="Items in the basket"
              max="${items.length}"
              value="${done}"
            ></progress>
          </div>
          ${this._typesFailed
            ? loadErrorTpl('We could not sort the list by aisle.', () => this._loadTypes())
            : nothing}
          ${this._types ? this._tabsTpl(items, this._types) : nothing} ${this._itemsTpl(items)}
        </section>

        <aside class="shopping-side">
          <section class="shopping-card" aria-labelledby="servings-title">
            <h3 id="servings-title">Servings</h3>
            <servings-stepper
              value="${servings}"
              @servings-change="${(ev: CustomEvent<number>) => this._update({ servings: ev.detail })}"
            ></servings-stepper>
            <p class="shopping-note">
              The API does not say how many people the recipe serves. We assume ${RECIPE_SERVINGS}.
            </p>
          </section>
          ${this._formTpl}
        </aside>
      </div>
    `;
  }

  _tabsTpl(items: ShoppingItem[], types: IngredientTypes) {
    const left = (aisle: string) =>
      items.filter(item => !item.done && aisleOf(item.name, types) === aisle).length;
    const used = AISLES.filter(aisle => items.some(item => aisleOf(item.name, types) === aisle));
    return html`
      <aisle-tabs
        .tabs="${[
          { name: ALL, left: items.filter(item => !item.done).length },
          ...used.map(name => ({ name, left: left(name) })),
        ]}"
        .selected="${this._aisle}"
        @aisle-change="${(ev: CustomEvent<string>) => (this._aisle = ev.detail)}"
      ></aisle-tabs>
    `;
  }

  _itemsTpl(items: ShoppingItem[]) {
    const { _types: types, _aisle: aisle } = this;
    const visible =
      types && aisle !== ALL ? items.filter(item => aisleOf(item.name, types) === aisle) : items;
    return html`
      <div role="${types ? 'tabpanel' : nothing}" aria-label="${types ? aisle : nothing}">
       <ul>
        ${repeat(
          visible,
          item => item.name,
          item => {
            const quantity = quantityOf(item, this._list?.servings ?? RECIPE_SERVINGS);
            return html`
              <li class="shopping-item ${item.done ? 'done' : ''}">
                <label>
                  <md-checkbox
                    touch-target="wrapper"
                    aria-label="${item.name}"
                    .checked="${live(item.done)}"
                    @change="${() => this._toggle(item)}"
                  ></md-checkbox>
                  <span class="shopping-name">${item.name}</span>
                  ${item.extra ? html`<span class="shopping-extra">Extra</span>` : nothing}
                  <span class="shopping-quantity">${quantity}</span>
                </label>
              </li>
            `;
          },
        )}
       </ul>
      </div>
    `;
  }

  get _formTpl() {
    return html`
      <form
        class="shopping-card"
        aria-labelledby="extra-title"
        novalidate
        @submit="${this._addExtra}"
        @keydown="${(ev: KeyboardEvent) =>
          ev.key === 'Enter' &&
          (ev.target as HTMLElement).localName === 'md-outlined-text-field' &&
          (ev.currentTarget as HTMLFormElement).requestSubmit()}"
      >
        <h3 id="extra-title">Something else?</h3>
        <md-outlined-text-field
          name="name"
          label="Item"
          @input="${() => (this._errors = { ...this._errors, name: undefined })}"
          ?error="${Boolean(this._errors.name)}"
          error-text="${this._errors.name ?? ''}"
        ></md-outlined-text-field>
        <md-outlined-text-field
          name="quantity"
          label="Quantity"
          @input="${() => (this._errors = { ...this._errors, quantity: undefined })}"
          supporting-text="Such as 6 or 500g"
          ?error="${Boolean(this._errors.quantity)}"
          error-text="${this._errors.quantity ?? ''}"
        ></md-outlined-text-field>
        <md-filled-button type="submit">Add to the list</md-filled-button>
        <p class="shopping-note" role="status">${this._added}</p>
      </form>
    `;
  }

  _update(changes: Partial<ShoppingList>) {
    this.pageController.publish('shopping-list', { ...this._list, ...changes });
  }

  _toggle(toggled: ShoppingItem) {
    this._update({
      items: this._list?.items.map(item =>
        item === toggled ? { ...item, done: !item.done } : item,
      ),
    });
  }

  _addExtra(ev: SubmitEvent) {
    ev.preventDefault();
    if (!this._list) {
      return;
    }
    const field = (name: string) =>
      this.querySelector(`md-outlined-text-field[name="${name}"]`) as MdOutlinedTextField;
    const name = field('name').value.trim();
    const quantity = field('quantity').value.trim();
    const { items } = this._list;

    this._added = '';
    this._errors = {};
    if (!name) {
      this._errors.name = 'Write what you need';
    } else if (items.some(item => item.name.toLowerCase() === name.toLowerCase())) {
      this._errors.name = `${name} is already on the list`;
    }
    if (!/^\d/.test(quantity) || parseFloat(quantity) === 0) {
      this._errors.quantity = 'Start with a number, such as 6 or 500g';
    }
    if (this._errors.name || this._errors.quantity) {
      field(this._errors.name ? 'name' : 'quantity').focus();
      return;
    }

    this._update({ items: [...items, { name, measure: quantity, done: false, extra: true }] });
    this._added = this._types
      ? `${name} added to ${aisleOf(name, this._types)}`
      : `${name} added to the list`;
    field('name').value = '';
    field('quantity').value = '';
    field('name').focus();
  }

  onPageLeave() {
    this._layout?.resetScroll();
  }
}
