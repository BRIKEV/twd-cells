type Recipe = {
  idMeal: string;
  strMeal: string;
  strCategory: string;
  strMealThumb: string;
  strInstructions: string;
  strYoutube: string;
};

type Category = {
  strCategory: string;
  strCategoryDescription: string;
  strCategoryThumb: string;
};

type Ingredient = {
  idIngredient: string;
  strIngredient: string;
  strType: string | null;
};
