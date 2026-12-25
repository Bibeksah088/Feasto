import "./App.css";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import PlaceOrder from "./pages/PlaceOrder";
import Cart from "./pages/Cart";
import Footer from "./components/Footer";
import { Routes, Route, useLocation } from "react-router-dom";
import Login from "./components/Login";
import { StoreContext } from "./context/StoreContext";
import Verify from "./pages/Verify";
import { useContext, useLayoutEffect } from "react";
import MyOrders from "./pages/MyOrders";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import About from "./components/WhyFeasto";

function App() {
  const location = useLocation();
  useLayoutEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo({top:0,behavior:"instant"});
  }, [location]);
  const { login } = useContext(StoreContext);
  return (
    <>
      <ToastContainer />
      {login && <Login />}
      <div className="min-h-screen">
        <Navbar/>
        <Routes>
          <Route path="/" element={<Home/>}/>
          <Route path="/about" element={<About/>}/>
          <Route path="/cart" element={<Cart />}/>
          <Route path="/placeorder" element={<PlaceOrder/>}/>
          <Route path="/verify" element={<Verify />} />
          <Route path="/myorders" element={<MyOrders />} />
        </Routes>
        <Footer />
      </div>
    </>
  );
}

export default App;
