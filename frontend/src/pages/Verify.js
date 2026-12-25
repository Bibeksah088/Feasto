import React, { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { StoreContext } from "../context/StoreContext";

export default function Verify() {
  const [params] = useSearchParams();
  const {url,token,setCartItems} = useContext(StoreContext);
  const [message,setMessage] = useState("Checking payment…");
  const orderId = params.get("orderId");
  useEffect(() => {
    async function check() {
      try {
        const {data} = await axios.post(url+"/api/v1/order/verify",{orderId},{headers:{token}});
        if (data.testCompleted) {
          setMessage("Test payment completed. No money was charged or delivery scheduled.");
          return;
        }
        if (data.success) {
          setMessage("Payment confirmed. Thank you!");
          const cart = await axios.post(url+"/api/v1/cart/getcartitems",{},{headers:{token}});
          setCartItems(cart.data.data || {});
          return;
        }
      } catch { /* Keep the order available for a later status check. */ }
      setMessage("Payment not confirmed yet. Check My Orders before paying again.");
    }
    check();
  },[orderId,url,token,setCartItems]);
  return <main className="text-center my-20"><h1 className="text-xl mb-5">{message}</h1><Link className="underline" to="/myorders">My Orders</Link></main>;
}
