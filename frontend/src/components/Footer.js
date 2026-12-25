import React from "react";
import { Link } from "react-router-dom";
import { FiMail, FiPhone, FiArrowUp } from "react-icons/fi";
import Policy from "./Policy";

export default function Footer() {
  return <footer id="Contact" className="bg-stone-950 text-stone-300 mt-16">
    <div className="max-w-[1280px] mx-auto px-6 md:px-[30px] pt-12 pb-24">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="text-3xl font-bold tracking-tight text-white">Feasto<span className="text-orange-400">.</span></Link>
          <p className="mt-3 text-stone-400">Find a dish. Make it yours.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col items-start gap-3">
          <h2 className="font-semibold text-white">Explore</h2>
          <Link to="/">Home</Link><Link to="/#ExploreMenu">Menu</Link><Link to="/about">About Us</Link>
        </nav>
        <div className="flex flex-col items-start gap-3">
          <h2 className="font-semibold text-white">Policies</h2>
          <Policy/><Policy privacy/>
        </div>
        <div className="col-span-2 md:col-span-1 flex flex-col gap-3">
          <h2 className="font-semibold text-white">Contact us</h2>
          <a className="flex items-center gap-2" href="tel:+917325842656"><FiPhone/>+91 73258 42656</a>
          <a className="flex items-center gap-2" href="mailto:feasto16@gmail.com"><FiMail/>feasto16@gmail.com</a>
        </div>
      </div>
      <div className="border-t border-stone-700 pt-5 mt-10 flex justify-between text-xs text-stone-400">
        <span>© {new Date().getFullYear()} Feasto</span>
        <button className="flex gap-2 items-center" onClick={()=>window.scrollTo(0,0)}>Back to top <FiArrowUp/></button>
      </div>
    </div>
  </footer>;
}
