/** TheMealDB does not say how many people a recipe serves, so the app assumes this. */
export const RECIPE_SERVINGS = 4;

export const AISLES = ['Produce', 'Meat and fish', 'Dairy', 'Bakery', 'Pantry'] as const;
export type Aisle = (typeof AISLES)[number];

export type ShoppingItem = {
  name: string;
  measure: string;
  done: boolean;
  /** Added by hand: its quantity does not change with the servings */
  extra?: boolean;
};

export type ShoppingList = {
  recipeId: string;
  recipeName: string;
  servings: number;
  items: ShoppingItem[];
};

/** Type of each ingredient, by its name in lower case. Many have no type. */
export type IngredientTypes = Map<string, string | null>;

export function listFromRecipe(recipe: Recipe): ShoppingList {
  const fields = recipe as unknown as Record<string, string | null>;
  const items: ShoppingItem[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = fields[`strIngredient${i}`]?.trim();
    if (name) {
      items.push({ name, measure: fields[`strMeasure${i}`]?.trim() ?? '', done: false });
    }
  }
  return {
    recipeId: recipe.idMeal,
    recipeName: recipe.strMeal,
    servings: RECIPE_SERVINGS,
    items,
  };
}

const AISLE_OF_TYPE: Record<string, Aisle> = {
  'Root Vegetable': 'Produce',
  Vegetable: 'Produce',
  Fruit: 'Produce',
  Mushroom: 'Produce',
  Meat: 'Meat and fish',
  Fish: 'Meat and fish',
  Seafood: 'Meat and fish',
  Dairy: 'Dairy',
  Cheese: 'Dairy',
  Bread: 'Bakery',
  Pastry: 'Bakery',
};

/** For the ingredients that come without a type */
const AISLE_OF_NAME: [RegExp, Aisle][] = [
  [/\b(garlic|onions?|cucumber|tomato(es)?|carrots?|potato(es)?|lettuce|avocado|lemons?|limes?|mint|parsley|basil|spinach|ginger)\b/i, 'Produce'],
  [/\b(beef|lamb|pork|chicken|turkey|bacon|mince|sausages?|fish|salmon|tuna|cod|prawns?)\b/i, 'Meat and fish'],
  [/\b(milk|cream|yogh?urt|cheese|butter|eggs?)\b/i, 'Dairy'],
  [/\b(bread|buns?|tortillas?|pitta)\b/i, 'Bakery'],
];

export function aisleOf(name: string, types: IngredientTypes): Aisle {
  const type = types.get(name.toLowerCase());
  if (type) {
    return AISLE_OF_TYPE[type] ?? 'Pantry';
  }
  return AISLE_OF_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? 'Pantry';
}

const FRACTIONS: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75 };
const NUMBER = /^(?:(\d+)\s+)?(\d+)\/(\d+)|^(\d+(?:\.\d+)?)?\s*([¼½¾])|^(\d+(?:\.\d+)?)/;

function formatNumber(value: number): string {
  if (value >= 20) {
    return String(Math.round(value));
  }
  const quarters = Math.max(1, Math.round(value * 4));
  const whole = Math.floor(quarters / 4);
  const fraction = ['', '¼', '½', '¾'][quarters % 4];
  return `${whole || ''}${fraction}`;
}

/** Multiplies the number a measure starts with. "For frying" stays as it is. */
export function scaleMeasure(measure: string, factor: number): string {
  const match = measure.match(NUMBER);
  if (!match || factor === 1) {
    return measure;
  }
  const [text, whole, top, bottom, mixed, sign, plain] = match;
  const value = bottom
    ? Number(whole ?? 0) + Number(top) / Number(bottom)
    : sign
    ? Number(mixed ?? 0) + FRACTIONS[sign]
    : Number(plain);
  return formatNumber(value * factor) + measure.slice(text.length);
}

export function quantityOf(item: ShoppingItem, servings: number): string {
  return item.extra ? item.measure : scaleMeasure(item.measure, servings / RECIPE_SERVINGS);
}
