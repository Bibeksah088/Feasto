import { localSearch, dietMatches } from "../menuSearch";
import React, { useState, useRef, useEffect, useContext } from "react";
import { FiMic, FiX, FiSend, FiSquare } from "react-icons/fi";
import axios from "axios";
import { StoreContext } from "../context/StoreContext";
import ChatMessage from "./ChatMessage";

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function Chatbot({open, setOpen, resetCategory}) {
  const { food_list, url, token } = useContext(StoreContext);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");
  const mic = useRef(null);
  const list = useRef(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.lastElementChild?.offsetTop || 0;
  }, [messages, open, busy]);
  useEffect(() => () => mic.current?.abort(), []);

  async function search(value) {
    const query = value.trim().slice(0,200);
    if (!query || busy) return;
    setInput("");
    setNotice("");
    setBusy(true);
    setMessages(prev => [...prev.slice(-18), {text:query}]);
    let items = localSearch(food_list, query);
    let local = true;
    if (token && !items.length) {
      try {
        const {data} = await axios.post(url + "/api/v1/food/search", {query}, {headers:{token}, timeout:10000});
        const found = data.ids.map(id => food_list.find(d => d._id === id)).filter(d => d && dietMatches(d, query));
        if (found.length || !data.ids.length) {
          items = found;
          local = false;
        }
      } catch {
        // Basic menu matching remains available during service interruptions.
      }
    }
    const text = items.length ? items.length + (items.length === 1 ? " match." : " matches.") + " Tap a dish to see it." : "No matches. Try a dish name or a budget like “under 200”.";
    setMessages(prev => [...prev, {bot:true, text:(local ? "Quick search · " : "") + text, items}]);
    setBusy(false);
  }

  function listen() {
    if (mic.current) return mic.current.stop();
    const recognizer = new Speech();
    recognizer.lang = "en-IN";
    recognizer.onresult = e => {
      if (mic.current === recognizer) search(e.results[0][0].transcript);
    };
    recognizer.onerror = () => setNotice("Couldn’t hear you. Check microphone access or type below.");
    recognizer.onend = () => { mic.current = null; setListening(false); };
    try {
      recognizer.start();
      mic.current = recognizer;
      setNotice("");
      setListening(true);
    } catch { setNotice("Microphone unavailable. Type your request below."); }
  }

  function close() {
    if (mic.current) {
      mic.current.onerror = null;
      mic.current.abort();
      mic.current = null;
      setListening(false);
    }
    setOpen(false);
  }

  if (!open) return <button onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-gray-900 text-white rounded-full shadow-xl px-5 py-3 font-semibold"><FiMic /> Ask Feasto</button>;
  return <aside aria-label="Food assistant" className="fixed bottom-4 right-4 z-50 bg-white rounded-3xl shadow-2xl border w-[min(380px,calc(100vw-2rem))] h-[min(560px,85dvh)] flex flex-col overflow-hidden">
    <div className="bg-gray-900 text-white p-5 flex justify-between items-center">
      <h2 className="text-lg font-semibold">Ask Feasto</h2>
      <button onClick={close} aria-label="Close assistant"><FiX size={22}/></button>
    </div>
    <div ref={list} className="relative flex-1 overflow-y-auto p-4" aria-live="polite">
      <ChatMessage isBot message="What sounds good? Try veg, non-veg, a dish or a budget." />
      {!messages.length && ["Veg","Non-veg","Chicken biryani","Under ₹200","Salads"].map(q => <button key={q} disabled={!food_list.length || listening} className="text-sm rounded-full border px-3 py-2 mr-2 mb-2 hover:bg-orange-50" onClick={() => search(q)}>{q}</button>)}
      {messages.map((m,i) => <div key={i}>
        <ChatMessage isBot={m.bot} message={m.text}/>
        {m.items?.map(d => <button key={d._id} className="flex w-full items-center text-left gap-3 mb-2 p-2 border rounded-xl hover:bg-orange-50 text-sm" onClick={() => {
          close();
          resetCategory();
          requestAnimationFrame(() => document.getElementById("dish-"+d._id)?.scrollIntoView({block:"center"}));
        }}>
          <img className="w-12 h-12 rounded-lg object-cover" src={d.image.startsWith("/") ? d.image : url+"/images/"+d.image} alt=""/>
          <span className="flex-1 font-medium">{d.name}</span>₹{d.price}
        </button>)}
      </div>)}
      {busy && <p>Searching the menu…</p>}
    </div>
    <p role="status" className="text-xs text-gray-600 px-4">{!food_list.length ? "Loading menu…" : listening ? "Listening…" : notice || (Speech ? "Your browser processes voice. Signed-in queries may go to Groq." : "Voice unavailable in this browser. Type below.")}</p>
    <form className="flex gap-2 p-4" onSubmit={e => {e.preventDefault(); search(input);}}>
      <input aria-label="Food request" className="min-w-0 flex-1 border px-3 rounded-xl text-sm" maxLength={200} value={input} onChange={e => setInput(e.target.value)} placeholder="Find a dish…" />
      {Speech && <button type="button" disabled={busy || !food_list.length} aria-label={listening ? "Stop listening" : "Start listening"} onClick={listen} className="rounded-xl bg-orange-100 text-orange-800 p-3">{listening ? <FiSquare/> : <FiMic/>}</button>}
      <button disabled={busy || listening || !food_list.length} aria-label="Send request" className="rounded-xl bg-orange-700 text-white p-3"><FiSend/></button>
    </form>
  </aside>;
}
