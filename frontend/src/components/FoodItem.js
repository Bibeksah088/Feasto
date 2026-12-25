import React, { useContext } from "react";
import { FiMinus, FiPlus } from "react-icons/fi";
import { StoreContext } from "../context/StoreContext";

export default function FoodItem({ _id, name, image, price, description, category }) {
  const { cartItems, addToCart, removeFromCart, url } = useContext(StoreContext);
  const imageUrl = image.startsWith("/") || image.startsWith("data:") ? image : url + "/images/" + image;
  const quantity = cartItems[_id] || 0;
  return <article id={"dish-"+_id} className="mt-5 border border-stone-200 hover:shadow-lg transition rounded-2xl overflow-hidden bg-white">
    <img src={imageUrl} loading="lazy" decoding="async" alt={name} className="w-full aspect-[4/3] object-cover"/>
    <div className="p-4">
      <div className="flex gap-2 items-start justify-between font-semibold">
        <h3>{name}</h3><span className="text-orange-800">₹{price}</span>
      </div>
      <div className="flex items-center justify-between gap-3 mt-3">
        <p className="line-clamp-2 text-sm text-stone-600">{description?.startsWith("Food provides essential") ? category?.replace("Deserts","Desserts") : description}</p>
        <div className="flex items-center bg-orange-50 rounded-full font-semibold text-orange-800">
          {quantity>0 && <>
            <button className="p-3" aria-label={"Remove one "+name} onClick={()=>removeFromCart(_id)}><FiMinus/></button>
            <span>{quantity}</span>
          </>}
          <button className="p-3 flex items-center gap-1 text-sm" aria-label={"Add "+name} onClick={()=>addToCart(_id)}>{!quantity && "Add"}<FiPlus/></button>
        </div>
      </div>
    </div>
  </article>;
}
