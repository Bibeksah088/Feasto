import React, { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiCheckCircle, FiClock, FiXCircle } from "react-icons/fi";
import axios from "axios";
import { StoreContext } from "../context/StoreContext";

const outcomes = {
  checking: ["Checking payment…", "Please wait while we confirm your payment."],
  paid: ["Payment completed", "Thank you. Follow your delivery in My Orders."],
  demo: ["Demo complete", "Your sandbox checkout succeeded. Choose UPI to place a real order."],
  failed: ["Payment failed", "Your payment didn’t go through. Review your cart and try another payment method."],
  cancelled: ["Checkout cancelled", "Your items are still in your cart."],
  expired: ["Checkout expired", "Return to your cart to start a new checkout."],
  open: ["Checkout incomplete", "The payment session is still open. Check My Orders before trying again."],
  pending: ["Awaiting confirmation", "Check My Orders before trying again to avoid a duplicate payment."]
};

export default function Verify() {
  const [params] = useSearchParams();
  const {url,token,setCartItems} = useContext(StoreContext);
  const [status,setStatus] = useState("checking");
  const orderId = params.get("orderId");
  const cancelled = params.get("cancelled") === "1";
  useEffect(() => {
    let stopped = false;
    let timer;
    setStatus("checking");
    async function check(attempt = 0) {
      try {
        const {data} = await axios.post(url+"/api/v1/order/verify",{orderId},{headers:{token}});
        if (stopped) return;
        if (data.success) {
          setStatus("paid");
          axios.post(url+"/api/v1/cart/getcartitems",{},{headers:{token}})
            .then(cart => { if (!stopped) setCartItems(cart.data.data || {}); })
            .catch(() => {});
          return;
        }
        if (data.testCompleted) return setStatus("demo");
        if (cancelled && data.status === "open") return setStatus("cancelled");
        if (data.status === "pending" && attempt < 3) {
          timer = setTimeout(()=>check(attempt+1),2500);
          return;
        }
        setStatus(["failed","cancelled","open","expired"].includes(data.status) ? data.status : "pending");
      } catch {
        if (!stopped) setStatus("pending");
      }
    }
    check();
    return () => { stopped = true; clearTimeout(timer); };
  },[orderId,cancelled,url,token,setCartItems]);

  const [title,detail] = outcomes[status];
  const retry = ["failed","expired","cancelled","demo"].includes(status);
  return <main className="mx-auto my-16 max-w-md rounded-3xl border p-8 text-center shadow-sm" aria-live="polite">
    <div className="flex justify-center mb-4">
      {status==="paid" || status==="demo" ? <FiCheckCircle size={42} className="text-green-700"/> :
        retry ? <FiXCircle size={42} className="text-red-700"/> : <FiClock size={42} className="text-orange-700"/>}
    </div>
    <h1 className="text-2xl font-semibold">{title}</h1>
    <p className="mt-3 text-stone-600">{detail}</p>
    {status!=="checking" && <Link className="inline-block mt-6 px-6 py-3 rounded-xl bg-orange-700 text-white" to={retry ? "/cart" : "/myorders"}>
      {retry ? "Return to cart" : "My orders"}
    </Link>}
  </main>;
}
