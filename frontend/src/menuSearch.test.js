import { food_list, menu_list } from "./assets/frontend_assets/assets";
import { localSearch, matchesCategory, tagsFor } from "./menuSearch";

test("all bundled dishes are discoverable and category searches agree with Explore", () => {
  for (const dish of food_list) expect(tagsFor(dish).length).toBeGreaterThan(0);
  for (const {menu_name} of menu_list) {
    const expected = food_list.filter(d => matchesCategory(d, menu_name));
    expect(localSearch(food_list, menu_name)).toEqual(expected);
  }
  expect(localSearch(food_list, "salads")).toHaveLength(4);
  expect(localSearch(food_list, "dessert")).toHaveLength(8);
  expect(localSearch(food_list, "non veg")).toHaveLength(7);
  expect(localSearch(food_list, "veg").length).toBeGreaterThan(10);
});

test("diet terms match whole words, descriptions and compound requests", () => {
  const menu = [
    {name:"Mutton Korma", category:"Curries", price:350},
    {name:"Chicken Salad", category:"Salad", price:140},
    {name:"Veg Salad", category:"Salads", price:100},
    {name:"Hyderabadi Biryani", description:"Rice with chicken", price:300},
    {name:"Kadai Paneer", category:"Paneer", price:220}
  ];
  for (const query of ["non veg", "nonveg", "non-vegetarian", "show me non veg dishes"]) {
    expect(localSearch(menu, query)).toEqual([menu[0], menu[1], menu[3]]);
  }
  expect(localSearch(menu, "vegetarian")).toEqual([menu[2],menu[4]]);
  expect(localSearch(menu, "veg salads")).toEqual([menu[2]]);
  expect(localSearch(menu, "nonveg under 200")).toEqual([menu[1]]);
  expect(localSearch(menu, "chicken biriyani")).toEqual([menu[3]]);
});
