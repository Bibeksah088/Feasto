import { createContext, useEffect} from "react";
import { food_list as staticFoodList } from "../assets/frontend_assets/assets";
import { useState } from "react";
import axios from "axios";

export const StoreContext = createContext();

const StoreContextProvider=(props)=>{

    const [cartItems,setCartItems]=useState({});
    const [login,setlogin]=useState(false);
    const url = (process.env.REACT_APP_API_URL?.trim() || "https://feasto-vzg9.onrender.com").replace(/\/+$/, "");
    const [token,setToken]=useState(() => localStorage.getItem("token") || "");
    const [food_list,setFoodList]=useState(staticFoodList);

    const addToCart= async (itemId)=>{
        if(!cartItems[itemId]){
            setCartItems(prev=>({...prev,[itemId]:1}));
        }
        else if(cartItems[itemId]){
            setCartItems(prev=>({...prev,[itemId]:prev[itemId]+1}));
        }
        if(token){
            await axios.post(url+"/api/v1/cart/addtocart",{itemId},{headers:{token}})
        }
    }

    const removeFromCart=(itemId)=>{
        setCartItems(prev=>({...prev,[itemId]:prev[itemId]-1}));
        if(token){
            axios.post(url+"/api/v1/cart/removefromcart",{itemId},{headers:{token}})
        }
    }

    const totalCartAmount = () => {
        let totalAmount = 0;
        for (const item in cartItems) {
            if (cartItems[item] > 0) {
                let iteminfo = food_list.find((product) => product._id === item);
                if (iteminfo) {  // Check if iteminfo is defined
                    totalAmount += iteminfo.price * cartItems[item];
                }
            }
        }
        return totalAmount;
    };
    

    // Render the bundled catalog immediately, then revalidate without blocking the cart.
    useEffect(() => {
        const controller = new AbortController();
        axios.get(url + "/api/v1/food/get", {signal:controller.signal})
            .then(({data}) => {
                if (Array.isArray(data.data) && data.data.length) setFoodList(data.data);
            })
            .catch(() => { /* The bundled catalog is already visible. */ });
        return () => controller.abort();
    }, [url]);

    useEffect(() => {
        if (!token) return;
        const controller = new AbortController();
        axios.post(url + "/api/v1/cart/getcartitems", {}, {headers:{token}, signal:controller.signal})
            .then(({data}) => {
                // Don't overwrite quantities edited while the server was waking up.
                setCartItems(current => ({...data.data, ...current}));
            })
            .catch(() => { /* Preserve local cart edits if the request fails. */ });
        return () => controller.abort();
    }, [url,token]);

    const contextvalue={
        food_list,
        cartItems,
        setCartItems,
        addToCart,
        removeFromCart,
        login,
        setlogin,
        totalCartAmount,
        url,
        token,
        setToken
    }



    return(
        <StoreContext.Provider value={contextvalue}>
            {props.children}
        </StoreContext.Provider>
    )
}

export default StoreContextProvider;
