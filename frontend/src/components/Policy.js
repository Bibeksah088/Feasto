import React, { useRef } from "react";

export default function Policy({ privacy = false }) {
  const ref = useRef(null);
  const title = privacy ? "Privacy Policy" : "Terms & Conditions";
  return <>
    <button type="button" className="underline underline-offset-2 hover:text-orange-600" onClick={() => ref.current.showModal()}>{title}</button>
    <dialog ref={ref} aria-label={title} className="m-auto rounded-2xl p-6 w-[90%] max-w-md text-left text-sm text-gray-700 backdrop:bg-black/60">
      <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>
      <div className="space-y-3 leading-relaxed">
        {privacy ? <>
          <p>Feasto uses your name, email and hashed password to manage your account. A sign-in token stays in this browser until you sign out.</p>
          <p>We store your cart and use order details, address and phone number for delivery. Online checkout uses Stripe for payment processing.</p>
          <p>Voice search is optional. Your browser’s speech service may process audio. Signed-in searches may send the transcript or typed query and menu details to Groq. Keep personal information out of searches.</p>
        </> : <>
          <p>Keep your account secure and provide accurate contact and delivery details. Use Feasto only for genuine orders.</p>
          <p>Check your items, delivery fee, address and total before confirming. Menu availability and prices can change. Contact us promptly for changes or cancellations.</p>
          <p>Search suggestions may be inaccurate. Confirm ingredients and allergens directly with the restaurant before ordering.</p>
        </>}
        <p>Questions or requests? Email <a className="underline" href="mailto:feasto16@gmail.com">feasto16@gmail.com</a>.</p>
      </div>
      <button type="button" className="mt-5 bg-gray-900 text-white px-5 py-2 rounded-xl" onClick={() => ref.current.close()}>Close</button>
    </dialog>
  </>;
}
