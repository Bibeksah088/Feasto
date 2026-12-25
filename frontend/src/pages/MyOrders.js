import React, { useContext, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import axios from "axios";
import { StoreContext } from "../context/StoreContext";

import { upiLink } from "../upi";

function UpiPayment({order, refresh}) {
  const {url,token} = useContext(StoreContext);
  const [reference,setReference] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const link = upiLink(order);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.post(url+"/api/v1/order/reference",{orderId:order._id,reference},{headers:{token}});
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Check My Orders before trying again.");
    } finally { setBusy(false); }
  }
  return <div className="mt-4 bg-orange-50 rounded-2xl p-5 text-center">
    {!order.upiReference && <>
      <h3 className="text-xl font-semibold">Pay ₹{order.amount.toFixed(2)} by UPI</h3>
      <p className="text-sm mt-2">Scan with a UPI app and verify the recipient and amount.</p>
      <QRCodeSVG value={link} size={212} marginSize={4} className="mx-auto my-4 max-w-full h-auto" title="UPI payment QR code"/>
      <p className="font-semibold mb-3">{order.upiAddress}</p>
      <a className="inline-block rounded-xl bg-orange-700 text-white px-5 py-3 font-semibold" href={link}>Open UPI app</a>
    </>}
    <p className="my-4 text-sm">{order.upiReference ? "Reference " + order.upiReference + " received. The merchant must check the bank credit. This page updates automatically. Do not pay again." : "Already paid? Submit your reference below. Never share your PIN or OTP."}</p>
    <form onSubmit={submit} className="flex flex-wrap gap-2 justify-center">
      <input className="rounded-lg p-3 border w-full max-w-xs" required aria-label="UPI reference" inputMode="numeric" pattern="[0-9]{12}" maxLength={12} placeholder="12-digit UPI reference (UTR)" value={reference} onChange={e=>setReference(e.target.value)}/>
      <button disabled={busy} className="rounded-lg bg-gray-900 text-white p-3">{order.upiReference ? "Correct reference" : "Submit for review"}</button>
    </form>
    {error && <p role="alert">{error}</p>}
  </div>;
}

function paymentLabel(order) {
  if (order.payment) return "Payment completed";
  if (order.testCompleted) return "Demo complete · Order not placed";
  if (order.checkoutStatus === "failed") return "Payment failed";
  if (order.checkoutStatus === "expired") return "Checkout expired";
  if (order.method === "card_test") return "Demo checkout incomplete";
  return order.upiReference ? "Bank credit review pending" : "Payment pending";
}

export default function MyOrders() {
  const {url,token,setlogin} = useContext(StoreContext);
  const [orders,setOrders] = useState(null);
  const [params,setParams] = useSearchParams();
  const [error,setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const {data} = await axios.post(url+"/api/v1/order/userorders",{},{headers:{token}});
      setOrders(data.data);
      setError("");
    } catch { setError("Could not load orders. Please refresh."); }
  },[url,token]);
  useEffect(()=>{ if(token) refresh(); },[token,refresh]);
  // Keep order fulfilment separate from payment confirmation.
  const selected = params.get("order");
  const watching = orders?.some(o => !o.payment && (o._id === selected || o.upiReference));
  useEffect(() => {
    if (!token || !watching) return;
    const check = () => { if (!document.hidden) refresh(); };
    const timer = window.setInterval(check, 10000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [token,watching,refresh]);
  if (!token) return <button className="m-8" onClick={()=>setlogin("Login")}>Sign in to view orders</button>;
  return <main className="max-w-2xl mx-auto px-4 my-10 space-y-4">
    <div className="flex justify-between"><h1 className="text-2xl font-bold">My orders</h1><button onClick={refresh}>Refresh status</button></div>
    {error || (!orders ? "Loading orders…" : !orders.length && "No orders yet.")}
    {orders?.map(order => {
      const open = params.get("order") === order._id;
      return <article key={order._id} className="border p-4 rounded-2xl shadow-sm">
        <div className="flex justify-between gap-3 font-semibold"><span role="status" className={order.payment ? "text-green-800" : "text-amber-800"}>{paymentLabel(order)}</span><span>₹{order.amount.toFixed(2)}</span></div>
        {order.payment && <p>Delivery status · {order.status}</p>}
        <p className="text-xs text-gray-500 my-2">Order {order._id}</p>
        <p>{order.items.map(i=>i.name+" × "+i.quantity).join(", ")}</p>
        {!order.payment && order.method==="upi" && <>
          <button className="text-orange-800 mt-3 font-semibold" onClick={()=>setParams(open ? {} : {order:order._id})}>{open ? "Hide details" : order.upiReference ? "View reference" : "View UPI payment"}</button>
          {open && <UpiPayment order={order} refresh={refresh}/>}
        </>}
        {!order.payment && !order.testCompleted && ["card","card_test","stripe_upi"].includes(order.method) && <a className="block mt-2 underline" href={"/verify?orderId="+order._id}>Check payment status</a>}
      </article>;
    })}
  </main>;
}
