import React, { useContext } from "react";
import { menu_list } from "../assets/frontend_assets/assets";
import { StoreContext } from "../context/StoreContext";
import { matchesCategory } from "../menuSearch";

const ExploreMenu = ({ category, setCategory }) => {
  const { food_list } = useContext(StoreContext);
  return (
    <section className="px-4 py-6 md:px-[30px]" id="ExploreMenu">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl md:text-3xl font-semibold">Explore our menu</h2>
        <button type="button" onClick={() => setCategory("All")} aria-pressed={category === "All"}
          className="text-sm font-semibold text-orange-800 rounded-full bg-orange-50 px-4 py-2">
          All dishes ({food_list.length})
        </button>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-x-2 gap-y-4 mt-6">
        {menu_list.map(({menu_name: name, menu_image: image}) => {
          const count = food_list.filter(item => matchesCategory(item, name)).length;
          if (!count) return null;
          const active = category === name;
          return <button type="button" key={name} aria-pressed={active}
            onClick={() => {
              setCategory(active ? "All" : name);
              requestAnimationFrame(() => document.getElementById("FoodDisplay")?.scrollIntoView({block:"start"}));
            }}
            className={"flex flex-col items-center rounded-2xl py-3 px-1 hover:bg-orange-50 " + (active ? "bg-orange-50 ring-2 ring-orange-500" : "")}>
            <img loading="lazy" decoding="async" src={image} alt="" className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover"/>
            <span className="text-sm font-semibold mt-2">{name}</span>
            <span className="text-xs text-gray-600">{count} {count === 1 ? "dish" : "dishes"}</span>
          </button>;
        })}
      </div>
    </section>
  );
};

export default ExploreMenu;
