import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import { StoreContext } from "../context/StoreContext";
import MyOrders from "./MyOrders";

jest.mock("axios", () => ({post: jest.fn()}));

test("reviewed payment completes without confusing delivery status with payment", async () => {
  jest.useFakeTimers();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  const root = createRoot(host);
  const order = {_id:"one",method:"upi",status:"Pending",upiReference:"123456789012",items:[],amount:44};
  axios.post.mockResolvedValueOnce({data:{data:[order]}})
    .mockResolvedValueOnce({data:{data:[{...order,payment:true}]}});
  try {
    await act(async () => {
      root.render(<MemoryRouter><StoreContext.Provider value={{token:"example",url:""}}>
        <MyOrders/>
      </StoreContext.Provider></MemoryRouter>);
    });
    expect(host.textContent).toContain("Bank credit review pending");
    await act(async () => { jest.advanceTimersByTime(10000); });
    expect(host.textContent).toContain("Payment completed");
    expect(host.textContent).toContain("Delivery status · Pending");
    await act(async () => { jest.advanceTimersByTime(10000); });
    expect(axios.post).toHaveBeenCalledTimes(2);
  } finally {
    act(()=>root.unmount());
    jest.useRealTimers();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
