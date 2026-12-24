// Normalize legacy API labels and spoken variants before matching whole words.
function normalize(value) {
  return String(value || "").toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bnon *(?:veg|vegetarian)s?\b/g, "nonveg")
    .replace(/\b(?:pure )?vegetarians?\b/g, "veg")
    .replace(/\b(?:deserts?|desserts?|sweets?)\b/g, "dessert")
    .replace(/\bbiriyani\b|\bbiryani\b/g, "biryani")
    .replace(/\bchineese\b/g, "chinese")
    .replace(/\bsandwiches\b/g, "sandwich")
    .replace(/\b(salad|roll|cake|drink|starter|bread|noodle|specialty|beverage|wrap|egg|prawn|kebab|burger|pizza)s\b/g, "$1")
    .trim();
}

const groups = {
  Salads: /\bsalad\b/,
  Rolls: /\b(roll|wrap|frankie)\b/,
  Desserts: /\b(dessert|cake|ice cream|kulfi|halwa|gulab jamun|jalebi|kheer|rasmalai|brownie)\b/,
  Sandwiches: /\b(sandwich|toast)\b/,
  Cake: /\b(cake|cupcake)\b/,
  Chinese: /\b(chinese|noodle|manchurian|hakka|chow mein)\b/,
  Biryani: /\bbiryani\b/,
  "Chicken Dishes": /\bchicken\b/,
  Starters: /\b(starter|appetizers?|samosa|pakora|tikka|kebab|chaat)\b/,
  Drinks: /\b(drink|beverage|lassi|soda|juice|shake|tea|coffee)\b/,
  Breads: /\b(naan|roti|paratha|chapati|kulcha)\b/,
  Paneer: /\bpaneer\b/,
  Pasta: /\bpasta\b/,
  Noodles: /\bnoodle\b/,
};

const meat = /\b(nonveg|chicken|mutton|lamb|goat|fish|seafood|prawn|shrimp|meat|beef|pork|bacon|egg|turkey|duck|crab|salmon|tuna|keema)\b/;
const plant = /\b(veg|vegan|paneer|mushroom|aloo|gobi|dal|chana|cauliflower|zucchini|tofu|vegetables?|corn|palak|bhindi|rajma|baingan)\b/;

export function tagsFor(item) {
  const name = normalize(item.name);
  const category = normalize(item.category);
  const fields = name + " " + category;
  const description = normalize(item.description);
  const tags = Object.keys(groups).filter(key => groups[key].test(fields));
  if (category === "bread" || category === "indian bread") tags.push("Breads");
  if (meat.test(fields) || meat.test(description)) {
    tags.push("Non-Vegetarian Specialties");
    if (/\bchicken\b/.test(description) && !tags.includes("Chicken Dishes")) tags.push("Chicken Dishes");
  } else if (plant.test(fields) || item.vegetarian) {
    tags.push("Vegetarian Delights");
  }
  return tags;
}

export function matchesCategory(item, category) {
  return category === "All" || tagsFor(item).includes(category);
}

export function localSearch(menu, query) {
  const text = query.toLowerCase();
  const limit = text.match(/(under|below|up to|less than)\s*₹?\s*(\d+)/);
  const words = normalize(text.replace(limit?.[0] || "", "")).split(" ");
  const exactGroup = Object.keys(groups).find(key => normalize(key) === words.join(" "));
  const terms = words.filter(w => w && !/^(i|a|an|the|want|please|find|me|some|show|can|you|have|like|for|give|recommend|rupees|food|dish|dishes|menu|rs|anything|something|options|varieties|categories|category|items?|all|only|delights?|specialties|specialities|pure|to|eat|available|are|what|do|suggest)$/.test(w));
  if (!terms.length && !limit && !words.includes("menu")) return [];
  return menu.filter(item => {
    if (limit && (limit[1] === "up to" ? item.price > +limit[2] : item.price >= +limit[2])) return false;
    if (exactGroup) return matchesCategory(item, exactGroup);
    const tags = tagsFor(item);
    const fields = normalize([item.name, item.category, ...tags].join(" ")).split(" ");
    return terms.every(term => {
      if (term === "veg") return tags.includes("Vegetarian Delights");
      if (term === "nonveg") return tags.includes("Non-Vegetarian Specialties");
      return fields.includes(term);
    });
  });
}

export function dietMatches(item, query) {
  const text = normalize(query);
  if (/\bnonveg\b/.test(text)) return matchesCategory(item, "Non-Vegetarian Specialties");
  if (/\bveg\b/.test(text)) return matchesCategory(item, "Vegetarian Delights");
  return true;
}
