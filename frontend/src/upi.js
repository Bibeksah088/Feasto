export function upiLink(order) {
  const params = new URLSearchParams({
    pa:order.upiAddress, pn:"Feasto", tr:order._id, tn:"Feasto "+order._id,
    am:order.amount.toFixed(2), cu:"INR"
  });
  return "upi://pay?" + params.toString().replace(/\+/g,"%20");
}
