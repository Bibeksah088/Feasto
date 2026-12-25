import React from "react";
import { useContext } from "react";
import { StoreContext } from "../context/StoreContext";
import { useNavigate } from "react-router-dom";
import { useState,useEffect } from "react";
import axios from "axios";

const PlaceOrder = () => {
  const {
    url,
    totalCartAmount,
    cartItems,
    token,
    food_list,
  } = useContext(StoreContext);
  const [data, setData] = useState({
    street: "",
    firstName: "",
    lastName: "",
    email: "",
    city: "",
    state: "",
    pinCode: "",
    country: "",
    phoneNumber: "",
  });

  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;

    setData((prev) => ({ ...prev, [name]: value }));
  };

  const navigate = useNavigate();
  const [method,setMethod] = useState("upi");
  const [cards,setCards] = useState(false);
  const [testCard,setTestCard] = useState(false);
  const [hostedUPI,setHostedUPI] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useEffect(() => {
    if (!token) navigate("/cart");
    axios.get(url+"/api/v1/order/methods").then(({data})=>{
      setCards(data.card === true);
      setTestCard(data.testCard === true);
      setHostedUPI(data.hostedUPI === true);
    }).catch(()=>setCards(false));
  }, [token,navigate,url]);

  const placeOrderHandler = async event => {
    event.preventDefault();
    if (busy || !totalCartAmount()) return;
    const items = food_list.filter(i=>cartItems[i._id]>0).map(i=>({_id:i._id,quantity:cartItems[i._id]}));
    setBusy(true);
    setError("");
    try {
      const response = await axios.post(url+"/api/v1/order/place",{
        items, method, amount:Math.round((totalCartAmount()+10)*100)/100, address:data
      },{headers:{token}});
      if (method === "upi" && response.data.orderId) {
        navigate("/myorders?order="+response.data.orderId);
        window.scrollTo(0,0);
      } else if (method !== "upi" && response.data.session_url) {
        window.location.assign(response.data.session_url);
      } else setError("Checkout unavailable. Check My Orders before retrying.");
    } catch (err) {
      setError(err.response?.data?.message || "Check My Orders before retrying checkout.");
    } finally { setBusy(false); }
  };

  return (
    <div className="my-[3rem] max-w-xl px-4 mx-auto">
      <div className="flex flex-col gap-5">
        <h2 className="text-3xl font-semibold">Delivery Information</h2>
        <form onSubmit={placeOrderHandler} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="text"
              name="firstName"
              onChange={onChangeHandler}
              value={data.firstName}
              placeholder="First Name"
              className="min-w-0 h-[20px] border border-black rounded-lg p-[1rem]"
            />
            <input
              required
              type="text"
              name="lastName"
              onChange={onChangeHandler}
              value={data.lastName}
              placeholder="Last Name"
              className="min-w-0 h-[20px] border border-black rounded-lg p-[1rem]"
            />
          </div>
          <input
            required
            type="email"
            name="email"
            onChange={onChangeHandler}
            value={data.email}
            placeholder="Email Address"
            className="w-full h-[20px] border border-black rounded-lg p-[1rem]"
          />
          <input required name="street" placeholder="House number, street and locality" className="border border-black p-3 rounded-lg" value={data.street} onChange={onChangeHandler}/>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="text"
              name="city"
              onChange={onChangeHandler}
              value={data.city}
              placeholder="City"
              className="min-w-0 h-[20px] border border-black rounded-lg p-[1rem]"
            />
            <input
              required
              type="text"
              name="state"
              onChange={onChangeHandler}
              value={data.state}
              placeholder="State"
              className="min-w-0 h-[20px] border border-black rounded-lg p-[1rem]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="number"
              name="pinCode"
              onChange={onChangeHandler}
              value={data.pinCode}
              placeholder="Pin Code"
              className="min-w-0 h-[20px] border border-black rounded-lg p-[1rem]"
            />
            <input
              required
              type="text"
              name="country"
              onChange={onChangeHandler}
              value={data.country}
              placeholder="Country"
              className="min-w-0 h-[20px] border border-black rounded-lg p-[1rem]"
            />
          </div>
          <input
            required
            type="number"
            name="phoneNumber"
            onChange={onChangeHandler}
            value={data.phoneNumber}
            placeholder="Phone Number"
            className="w-full h-[20px] border border-black rounded-lg p-[1rem]"
          />

          <div className="flex flex-col gap-[0.5rem] w-full mt-[2rem]">
            <p className="text-3xl font-semibold">Cart Totals</p>
            <div className="flex flex-col">
              <div className="flex justify-between">
                <p>Subtotal</p>
                <p>₹{totalCartAmount()}</p>
              </div>
              <div className="h-[2px] w-full bg-gray-600 mx-auto"></div>
            </div>

            <div className="flex flex-col mt-[1rem]">
              <div className="flex justify-between">
                <p>Delivery Fee</p>
                <p>₹{totalCartAmount() > 0 ? 10 : 0}</p>
              </div>
              <div className="h-[2px] w-full bg-gray-600 mx-auto"></div>
            </div>

            <div className="flex flex-col mb-[1rem]">
              <div className="flex justify-between">
                <p className="font-semibold">Total</p>
                <p>₹{totalCartAmount() > 0 ? totalCartAmount() + 10 : 0}</p>
              </div>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xl font-semibold">Payment method</legend>
            {hostedUPI && <label className="block rounded-xl border p-4">
              <input type="radio" name="method" checked={method==="stripe_upi"} onChange={()=>setMethod("stripe_upi")}/> UPI via Stripe · automatic confirmation
            </label>}
            <label className="block rounded-xl border p-4">
              <input type="radio" name="method" checked={method==="upi"} onChange={()=>setMethod("upi")}/> Direct UPI · manual confirmation
              <span className="block text-sm text-gray-600">After paying, submit your UTR. The merchant must confirm the bank credit.</span>
            </label>
            {cards && <label className="block rounded-xl border p-4">
              <input type="radio" name="method" checked={method==="card"} onChange={()=>setMethod("card")}/> Credit or debit card
            </label>}
            {testCard && <label className="block rounded-xl border p-4">
              <input type="radio" name="method" checked={method==="card_test"} onChange={()=>setMethod("card_test")}/> Credit or debit card · Test mode
              <span className="block text-sm text-gray-700 mt-1">Demo only. No money will be charged and no delivery will be placed.</span>
              {method==="card_test" && <span className="block rounded-lg p-3 mt-3 text-sm bg-amber-50">
                Use test card <strong>4242 4242 4242 4242</strong>, any future expiry and any three-digit CVC. Never enter real card details.
              </span>}
            </label>}
          </fieldset>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button disabled={busy || !totalCartAmount()} className="rounded-xl bg-orange-700 text-white p-4 font-semibold disabled:opacity-50">
            {busy ? "Starting checkout…" : method==="upi" ? "Generate UPI QR" : method==="card_test" ? "Try test checkout" : "Continue to Stripe"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PlaceOrder;
