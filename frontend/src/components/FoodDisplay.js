import React, { useContext } from "react";
import { StoreContext } from "../context/StoreContext";
import FoodItem from "./FoodItem";
import { matchesCategory } from "../menuSearch";

export default function FoodDisplay({ category, setCategory }) {
  const { food_list } = useContext(StoreContext);
  const dishes = food_list.filter(item => matchesCategory(item, category));
  return (
    <section className="px-4 md:px-[30px] py-5" id="FoodDisplay">
      <div className="flex justify-between items-center gap-3">
        <h2 aria-live="polite" className="text-2xl md:text-3xl font-semibold">
          {category === "All" ? "All dishes" : category} ({dishes.length})
        </h2>
        {category !== "All" && <button className="text-orange-800 font-semibold" onClick={() => setCategory("All")}>Clear filter</button>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 mb-5">
        {dishes.map(item => <FoodItem key={item._id} {...item}/>)}
      </div>
    </section>
  );
}
