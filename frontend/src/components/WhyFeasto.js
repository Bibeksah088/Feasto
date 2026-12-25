import React from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiMic, FiShoppingBag, FiGrid } from "react-icons/fi";
import { food_list } from "../assets/frontend_assets/assets";

export default function About() {
  return <main className="max-w-6xl mx-auto px-4 my-6 md:my-12">
    <section className="grid md:grid-cols-2 rounded-3xl bg-orange-50 overflow-hidden">
      <div className="p-8 md:p-14 self-center">
        <p className="uppercase text-orange-800 font-bold text-xs tracking-[.2em]">About us</p>
        <h1 className="text-4xl md:text-5xl font-bold mt-4 tracking-tight">Welcome to Feasto.</h1>
        <p className="my-6 text-stone-700 leading-relaxed">We built Feasto to make the question “What should we eat?” easier to answer. Browse by category, ask for a dish by voice, or start with a budget and see what fits.</p>
        <Link to="/#ExploreMenu" className="inline-flex items-center gap-3 bg-orange-700 text-white rounded-full px-5 py-3 font-semibold">Explore the menu <FiArrowRight/></Link>
      </div>
      <img className="w-full h-60 md:h-full object-cover" src={food_list.find(d => d._id === "34")?.image} alt="Paneer butter masala"/>
    </section>
    <section className="grid md:grid-cols-3 gap-8 my-12 px-4">
      {[[FiGrid,"Browse your way","Compare salads, rolls and biryanis, or narrow the menu to veg or non-veg dishes."],
        [FiMic,"Ask Feasto","Try “show me paneer under ₹250” in the voice assistant, or type your request."],
        [FiShoppingBag,"Follow your order","Review delivery charges before checkout and check payment and delivery status in My Orders."]
      ].map(([Icon,title,text])=><div key={title}><Icon className="text-orange-700 mb-4" size={24}/><h2 className="text-xl font-semibold">{title}</h2><p className="text-stone-600 leading-relaxed mt-2">{text}</p></div>)}
    </section>
  </main>;
}
