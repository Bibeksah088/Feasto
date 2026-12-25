import { Link } from "react-router-dom";
import React from "react";
import { assets } from "../assets/frontend_assets/assets";
import { FiArrowRight, FiMic } from "react-icons/fi";

export default function Header({ openSearch }) {
  return <section style={{backgroundImage: "linear-gradient(90deg,rgba(36,17,8,.86),rgba(36,17,8,.22)),url("+assets.headerBI+")"}}
    className="mx-4 md:mx-[30px] rounded-3xl bg-stone-900 bg-cover bg-center px-6 py-12 md:p-16 text-white">
    <p className="uppercase tracking-[.2em] text-xs font-semibold text-orange-200">Feasto delivery</p>
    <h1 className="text-4xl md:text-6xl font-bold tracking-tight mt-4 max-w-lg">What are you craving today?</h1>
    <div className="flex flex-wrap gap-3 mt-8">
      <Link to="/#ExploreMenu" className="rounded-full bg-white text-gray-900 px-5 py-3 flex items-center gap-2 font-semibold hover:bg-orange-100">Browse menu <FiArrowRight /></Link>
      <button onClick={openSearch} className="rounded-full bg-orange-700 hover:bg-orange-800 px-5 py-3 flex items-center gap-2 font-semibold"><FiMic /> Voice search</button>
    </div>
  </section>;
}
