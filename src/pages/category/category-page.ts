import { html, LitElement, nothing } from 'lit';
import { PageController } from '@open-cells/page-controller';
import { PageTransitionsMixin } from '@open-cells/page-transitions';
import { customElement, state, property } from 'lit/decorators.js';
import {
  getAllCategories,
  getMealsByCategory,
  getMealDetailsById,
} from '../../components/meals.js';
import '@material/web/button/outlined-button.js';
import '@material/web/icon/icon.js';
import { MdOutlinedIconButton } from '@material/web/iconbutton/outlined-icon-button.js';
import '@material/web/progress/circular-progress.js';
import { loadErrorTpl } from '../../components/load-error.js';
import '../../components/page-layout.js';
import { PageLayout } from '../../components/page-layout.js';

// @ts-ignore
@customElement('category-page')
export class CategoryPage extends PageTransitionsMixin(LitElement) {
  pageController = new PageController(this);
  
  private _layout: PageLayout | null = null;

  protected createRenderRoot(): HTMLElement | DocumentFragment {
    return this.shadowRoot || this;
  }

  static inbounds = {
    _categoriesList: { channel: 'categories' },
    _likedRecipes: { channel: 'liked-recipes' },
  };

  @state()
  protected _currentCategory: Category | null = null;

  @state()
  protected _recipesList: { [key: string]: any } | null = null;

  @state()
  protected _failed = false;

  @property({ type: Object })
  params: { category?: string } = {};

  willUpdate(props: any) {
    super.willUpdate?.(props);
    if (props.has('params') && this._categoriesList) {
      this.setCategory();
    }
  }

  async _getCurrentCategoryRecipes(categoryName: string) {
    if (this._recipesList?.[categoryName] || !categoryName) {
      return;
    }

    this._recipesList = null;
    this._failed = false;
    const recipes = await getMealsByCategory(categoryName);
    if (this._currentCategory?.strCategory !== categoryName) {
      return; // another category was opened meanwhile
    }

    this._failed = !recipes?.meals;
    if (recipes?.meals) {
      this._recipesList = { [categoryName]: recipes.meals };
    }
  }

  firstUpdated(props: any) {
    super.firstUpdated(props);

    this._layout = this.querySelector('page-layout');
    this._load();
  }

  async _load() {
    this._failed = false;
    if (!this._categoriesList) {
      const categories = (await getAllCategories())?.categories;
      if (!this.isConnected) {
        return;
      }
      if (!categories) {
        this._failed = true;
        return;
      }
      this.pageController.publish('categories', categories);
    }

    this.setCategory();
  }

  setCategory() {
    this._currentCategory = this._categoriesList?.find(
      (category: { strCategory: string }) =>
        category.strCategory?.toLowerCase() === this.params.category?.toLowerCase(),
    );
    this._failed = !this._currentCategory;
    if (this._currentCategory) {
      this._getCurrentCategoryRecipes(this._currentCategory.strCategory);
    }
  }

  render() {
    return html`
      <page-layout>
        ${this._currentCategory
          ? html` ${this._headerTpl} ${this._categoriesTpl} `
          : this._failed
          ? loadErrorTpl('We could not load this category.', () => this._load())
          : html`
              <md-circular-progress
                aria-label="Loading..."
                value="0.5"
                indeterminate
              ></md-circular-progress>
            `}
      </page-layout>
    `;
  }

  get _headerTpl() {
    return html`
      <div class="page-header">
        <ul class="page-header-sup">
          <li>
            <md-outlined-button
              aria-label="Back to home"
              href="#!/"
              @click="${() => this._navigateToHome}"
            >
              <md-icon filled slot="icon">arrow_back</md-icon>
              <span class="md-outlined-button-text">Back to</span> home
            </md-outlined-button>
          </li>
          <li>
            <md-outlined-button
              aria-label="favorite recipes"
              href="#!/favorite-recipes"
              @click="${() => this._navigateToFavoriteRecipes}"
            >
              <md-icon filled slot="icon">favorite</md-icon>
              ${this._likedRecipes.size}
              <span class="md-outlined-button-text">favorite recipes</span>
            </md-outlined-button>
          </li>
        </ul>

        <h2>${this._currentCategory?.strCategory}</h2>

        ${this._currentCategory?.strCategoryDescription
          ? html`<p class="categories-description">
              ${this._currentCategory.strCategoryDescription}
            </p>`
          : nothing}
      </div>
    `;
  }

  get _categoriesTpl() {
    return html`
      ${this._currentCategory && this._recipesList?.[this._currentCategory.strCategory]
        ? html`
            <ul class="page-categories categories-list">
              ${this._recipesList &&
              this._currentCategory &&
              this._recipesList[this._currentCategory.strCategory]?.map(
                (recipe: Recipe) => html`
                  <li class="category">
                    <div class="img-container">
                      <img src="${recipe.strMealThumb}" alt="" />
                    </div>

                    <a
                      class="recipe-title"
                      href="#!/recipe/${recipe.idMeal}"
                      @click="${(ev: CustomEvent) => this._navigateToRecipe(ev, recipe.idMeal)}"
                    >
                      ${recipe.strMeal}
                    </a>

                    <md-outlined-icon-button
                      aria-label="Add ${recipe.strMeal} to favorites"
                      toggle
                      @change="${(ev: CustomEvent) => this._addLikedRecipes(ev, recipe)}"
                      ?selected="${Boolean(
                        [...this._likedRecipes].find(item => item.idMeal === recipe.idMeal),
                      )}"
                    >
                      <md-icon>favorite</md-icon>
                      <md-icon slot="selected" filled>favorite</md-icon>
                    </md-outlined-icon-button>
                  </li>
                `,
              )}
            </ul>
          `
        : this._failed
        ? loadErrorTpl('We could not load the recipes.', () => this._load())
        : html`
            <md-circular-progress
              aria-label="Loading..."
              value="0.5"
              indeterminate
            ></md-circular-progress>
          `}
    `;
  }

  _navigateToHome(ev: CustomEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    this.pageController.navigate('home');
  }

  _navigateToFavoriteRecipes(ev: CustomEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    this.pageController.navigate('favorite-recipes');
  }

  _navigateToRecipe(ev: CustomEvent, recipeId: string) {
    ev.preventDefault();
    ev.stopPropagation();
    this.pageController.navigate('recipe', { recipeId: recipeId });
  }

  async _addLikedRecipes(ev: CustomEvent, recipe: Recipe) {
    const toggle = ev.target as MdOutlinedIconButton;
    const favoriteRecipe = (await getMealDetailsById(recipe.idMeal))?.meals?.[0];
    if (!favoriteRecipe) {
      toggle.selected = !toggle.selected; // nothing was saved
      return;
    }
    toggle.selected
      ? this._likedRecipes.add(favoriteRecipe)
      : this._delete(favoriteRecipe.idMeal, this._likedRecipes);
    this.pageController.publish('liked-recipes', this._likedRecipes);
    this.requestUpdate();
  }

  _delete(id: string, set: Set<{ idMeal: string }>) {
    for (const item of set) {
      if (item.idMeal === id) {
        set.delete(item);
      }
    }
  }

  onPageLeave() {
    this._layout?.resetScroll();
  }
}
