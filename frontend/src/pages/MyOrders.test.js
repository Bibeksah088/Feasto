import { upiLink } from "../upi";
test("UPI QR and app use identical order and rupee amount", () => {
  const link = upiLink({_id:"abc123",upiAddress:"merchant@example",amount:44});
  expect(link.startsWith("upi://pay?")).toBe(true);
  const params = new URL(link).searchParams;
  expect(params.get("am")).toBe("44.00");
  expect(params.get("cu")).toBe("INR");
  expect(params.get("pa")).toBe("merchant@example");
  expect(params.get("tr")).toBe("abc123");
});
