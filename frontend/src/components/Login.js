import Policy from "./Policy";
import React, { useContext, useState } from "react";
import { assets } from "../assets/frontend_assets/assets";
import { StoreContext } from "../context/StoreContext";
import axios from "axios";
import { toast } from "react-toastify";

const Login = () => {
  const { login, setlogin, url, setToken } = useContext(StoreContext);
  const currState = login;
  const [loading, setLoading] = useState(false);
  const [data, setdata] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [confirmPassword, setConfirmPassword] = useState("");

  const checks = [
    ["8+ characters", Array.from(data.password).length >= 8],
    ["Uppercase (A–Z)", /[A-Z]/.test(data.password)],
    ["Lowercase (a–z)", /[a-z]/.test(data.password)],
    ["Number (0–9)", /[0-9]/.test(data.password)],
    ["Symbol (!@#…)", /[\p{P}\p{S}]/u.test(data.password)]
  ];
  const complete = checks.filter(([, met]) => met).length;
  const OnchangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setdata({ ...data, [name]: value });
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    // Validate confirm password on signup
    if (currState === "Signup" && data.password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (currState === "Signup" && complete < checks.length) {
      toast.error("Complete all five password requirements");
      return;
    }

    let newurl = url;
    if (currState === "Login") {
      newurl += "/api/v1/user/login";
    } else {
      newurl += "/api/v1/user/signup";
    }

    setLoading(true);
    try {
      const response = await axios.post(newurl, data);

      if (response.data.success && response.data.token) {
        setToken(response.data.token);
        localStorage.setItem("token", response.data.token);
        toast.success(currState === "Login" ? "Welcome back!" : "Account created successfully!");
        setlogin(false);
      } else {
        toast.error(response.data.message || "The account service is unavailable. Please try again.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not reach the account service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-[60] flex justify-center items-start overflow-y-auto py-4 backdrop-blur-sm">
      <form
        onSubmit={onSubmit}
        className="my-auto w-[90%] max-w-[420px] rounded-2xl bg-white p-6 flex flex-col gap-4 shadow-2xl animate-fadein"
      >
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{currState === "Login" ? "Sign in" : "Create account"}</h1>
            <p className="text-sm text-gray-500 mt-1">
              {currState === "Login"
                ? "Welcome back to Feasto!"
                : "Create your Feasto account"}
            </p>
          </div>
          <img
            src={assets.cross}
            className="w-5 h-5 cursor-pointer hover:opacity-70 transition"
            alt="close"
            onClick={() => setlogin(false)}
          />
        </div>

        {/* Name — only on Signup */}
        {currState === "Signup" && (
          <input
            type="text"
            placeholder="Full Name"
            name="name"
            value={data.name}
            onChange={OnchangeHandler}
            required
            className="w-full h-12 border border-gray-300 rounded-xl px-4 text-sm focus:outline-none focus:border-[#f7983f] focus:ring-1 focus:ring-[#f7983f] transition"
          />
        )}

        {/* Email */}
        <input
          type="email"
          placeholder="Email Address"
          name="email"
          value={data.email}
          onChange={OnchangeHandler}
          required
          className="w-full h-12 border border-gray-300 rounded-xl px-4 text-sm focus:outline-none focus:border-[#f7983f] focus:ring-1 focus:ring-[#f7983f] transition"
        />

        {/* Password */}
        <input
          type="password"
          placeholder="Password"
          name="password" autoComplete={currState === "Signup" ? "new-password" : "current-password"} aria-describedby="password-checks"
          value={data.password}
          onChange={OnchangeHandler}
          required
          className="w-full h-12 border border-gray-300 rounded-xl px-4 text-sm focus:outline-none focus:border-[#f7983f] focus:ring-1 focus:ring-[#f7983f] transition"
        />

        {(currState === "Signup" || data.password) && (
          <div id="password-checks" className="bg-gray-50 rounded-xl p-3 text-xs">
            <p aria-live="polite" className="font-semibold mb-2">
              {currState === "Login" ? "New account rules only · " : "Password requirements · "}{complete}/5 met
            </p>
            <ul className="grid grid-cols-2 gap-1">
              {checks.map(([label, met]) => <li key={label} className={met ? "text-green-700" : "text-gray-600"}>
                <span aria-hidden="true">{met ? "✓ " : "○ "}</span><span className="sr-only">{met ? "Met " : "Missing "}</span>{label}
              </li>)}
            </ul>
          </div>
        )}
        {/* Confirm Password — only on Signup */}
        {currState === "Signup" && (
          <input
            type="password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className={`w-full h-12 border rounded-xl px-4 text-sm focus:outline-none transition ${
              confirmPassword && confirmPassword !== data.password
                ? "border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500"
                : "border-gray-300 focus:border-[#f7983f] focus:ring-1 focus:ring-[#f7983f]"
            }`}
          />
        )}

        {currState === "Signup" && (
          <div className="flex items-start gap-2 text-xs text-gray-600">
            <input id="accept" type="checkbox" className="w-4 h-4 accent-orange-600" required />
            <div><label htmlFor="accept">I agree to the </label><Policy /> and <Policy privacy />.</div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full h-12 rounded-xl text-white font-semibold text-base transition ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-orange-700 hover:bg-orange-800 active:scale-[0.98]"
          }`}
        >
          {loading ? "Please wait..." : currState === "Login" ? "Sign In" : "Create Account"}
        </button>

        {/* Toggle Login/Signup */}
        <p className="text-sm text-center text-gray-600">
          {currState === "Login" ? (
            <>
              Don't have an account?{" "}
              <span
                className="text-[#f7983f] cursor-pointer font-semibold hover:underline"
                onClick={() => {
                  setlogin("Signup");
                  setConfirmPassword("");
                }}
              >
                Sign Up
              </span>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <span
                className="text-[#f7983f] cursor-pointer font-semibold hover:underline"
                onClick={() => setlogin("Login")}
              >
                Login
              </span>
            </>
          )}
        </p>
      </form>
    </div>
  );
};

export default Login;
