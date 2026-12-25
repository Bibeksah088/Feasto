import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { BrowserRouter } from "react-router-dom";
import axios from "axios";
import StoreContextProvider from "../context/StoreContext";
import App from "../App";

jest.mock("axios", () => ({ get: jest.fn(), post: jest.fn() }));

test("menu renders with a stalled API and footer navigation works across pages", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  axios.get.mockReturnValue(new Promise(() => {}));
  axios.post.mockReturnValue(new Promise(() => {}));
  localStorage.setItem("token", "fixture");
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => {
      root.render(<BrowserRouter><StoreContextProvider><App/></StoreContextProvider></BrowserRouter>);
    });
    expect(host.querySelectorAll("#FoodDisplay article")).toHaveLength(41);
    expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("getcartitems"), {}, expect.any(Object));
    const click = async name => {
      const link = [...host.querySelectorAll("footer a")].find(a => a.textContent === name);
      await act(async () => { link.click(); });
    };
    await click("About Us");
    expect(host.querySelector("h1").textContent).toContain("Welcome to Feasto");
    await click("Menu");
    expect(window.location.hash).toBe("#ExploreMenu");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    await click("Home");
    expect(window.location.hash).toBe("");
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({top:0}));
  } finally {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
