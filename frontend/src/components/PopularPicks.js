import { matchesCategory } from "../menuSearch";
import React, { useContext } from "react";
import { StoreContext } from "../context/StoreContext";

const PopularPicks = ({setCategory}) => {
  const { food_list, url } = useContext(StoreContext);

  // Pick one item from each major category
  const categories = [
    "Starters",
    "Chicken Dishes",
    "Biryani",
    "Paneer",
    "Vegetarian Delights",
    "Drinks",
    "Desserts",
    "Rolls",
  ];

  const picks = [];
  for (const category of categories) {
    const match = food_list.find(item => matchesCategory(item, category) &&
      !picks.some(p => p._id === item._id));
    if (match) picks.push({ ...match, displayCategory: category });
  }

  // Fallback: if we got fewer than 4, take first items
  if (picks.length < 4) {
    for (const item of food_list) {
      if (!picks.find((p) => p._id === item._id)) {
        picks.push({ ...item, displayCategory: item.category });
      }
      if (picks.length >= 6) break;
    }
  }

  if (picks.length === 0) return null;

  // Determine image src — backend images use url+"/images/"+image, static imports are objects
  const getImageSrc = (image) => {
    if (typeof image === "string" && !image.startsWith("http") && !image.startsWith("data:") && !image.startsWith("/")) {
      return url + "/images/" + image;
    }
    return image;
  };

  return (
    <div className="px-4 md:px-[30px] py-8">
      <div className="flex flex-col gap-2 mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
          Popular picks
        </h2>
        <p className="text-gray-500 text-sm md:text-base max-w-[600px]">
          Explore a few favorites from across the menu.
        </p>
      </div>

      <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide">
        {picks.map((item) => (
          <button type="button"
            key={item._id}
            onClick={() => {
              setCategory("All");
              requestAnimationFrame(() => document.getElementById("dish-" + item._id)?.scrollIntoView({block:"center"}));
            }}
            className="text-left flex-shrink-0 w-[240px] rounded-2xl overflow-hidden border border-stone-200 hover:shadow-md transition-all duration-300 cursor-pointer group bg-white"
          >
            {/* Image */}
            <div className="relative h-[160px] overflow-hidden">
              <img
                loading="lazy" decoding="async" src={getImageSrc(item.image)}
                alt={item.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute top-3 left-3 bg-white text-stone-800 text-xs font-semibold px-3 py-1 rounded-full">
                {item.displayCategory || item.category}
              </div>
            </div>

            {/* Info */}
            <div className="p-4 flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-gray-800 text-sm">{item.name}</h3>
              </div>
              <p className="text-lg font-bold text-orange-800">₹{item.price}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default PopularPicks;
