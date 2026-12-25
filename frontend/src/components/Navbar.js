import React, { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiShoppingBag, FiUser, FiChevronDown } from "react-icons/fi";
import { StoreContext } from "../context/StoreContext";
import { assets } from "../assets/frontend_assets/assets";

const links = [["Home","/"],["Menu","/#ExploreMenu"],["About Us","/about"],["Mobile App","/#MobileApp"],["Contact","/#Contact"]];

export default function Navbar() {
  const { setlogin, token, setToken, cartItems, setCartItems } = useContext(StoreContext);
  const [open,setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const count = Object.values(cartItems).reduce((n,q)=>n+q,0);
  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setCartItems({});
    setOpen(false);
    navigate("/");
  }
  return <header className="max-w-[1280px] mx-auto px-4 md:px-[30px] flex items-center flex-wrap justify-between gap-3 py-4">
    <Link to="/" aria-label="Feasto home"><img src={assets.logo} alt="Feasto" className="w-32 md:w-36 h-11 object-contain"/></Link>
    <nav aria-label="Main" className="order-last lg:order-none w-full lg:w-auto flex items-center justify-between lg:gap-7 text-xs sm:text-sm font-medium">
      {links.map(([name,to]) => <Link key={to} to={to}
        aria-current={pathname+hash===to ? "location" : undefined}
        className="py-2 hover:text-orange-700 aria-[current=location]:text-orange-700">{name}</Link>)}
    </nav>
    <div className="relative flex gap-3 items-center">
      <button aria-label={"Cart, "+count+" items"} onClick={()=>token ? navigate("/cart") : setlogin("Login")} className="relative rounded-full bg-stone-100 p-3 hover:bg-orange-100">
        <FiShoppingBag size={18}/>{count>0 && <span className="absolute -right-1 -top-1 text-xs bg-orange-700 text-white rounded-full px-1.5">{count}</span>}
      </button>
      {token ? <>
        <button aria-expanded={open} aria-label="Account" onClick={()=>setOpen(!open)} className="flex items-center rounded-full border px-4 py-3 gap-2"><FiUser/><FiChevronDown/></button>
        {open && <div className="absolute right-0 top-full z-40 bg-white mt-2 shadow-xl rounded-xl border p-2 w-40 flex flex-col text-sm">
          <Link className="p-3 hover:bg-orange-50" to="/myorders" onClick={()=>setOpen(false)}>My orders</Link>
          <button className="text-left p-3 hover:bg-orange-50" onClick={logout}>Sign out</button>
        </div>}
      </> : <button onClick={()=>setlogin("Login")} className="rounded-full font-semibold text-sm px-5 py-3 bg-orange-700 hover:bg-orange-800 text-white">Sign in</button>}
    </div>
  </header>;
}
