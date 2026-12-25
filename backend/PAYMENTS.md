# Feasto payment operations

Run commands in the backend directory with Node 24 and the production Database_URL supplied securely. Keep all Stripe credentials on the server.

## Direct UPI

The QR and app link request the exact INR order total. Confirm the configured UPI_ID belongs to the intended recipient before taking orders. A direct link cannot tell Feasto that the bank received funds.

Set ORDER_ADMIN_KEY to a long random secret in the backend environment. Enter it in the admin Orders screen to review submitted UTRs, verify the bank credit and confirm the matching amount. Never put the key in a frontend build. The following shell workflow is also available.

1. Run `node review-upi.js list` to show orders with submitted references.
2. Check your receiving bank statement for the exact UTR, recipient and credited amount. Check the payment note against the order and resolve discrepancies before confirming. A screenshot or submitted reference alone is insufficient.
3. Only after matching the bank credit, run `node review-upi.js confirm ORDER_ID UTR AMOUNT_IN_RUPEES` using the actual values. The reference must be unique. Customers can refresh My Orders to see the result.

The merchant should use a payment provider with authenticated callbacks if automatic UPI reconciliation is required.

## Stripe

Configure STRIPE_SECRET_KEY with an activated live secret key. Register the HTTPS endpoint /api/v1/order/webhook on the backend for checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed and checkout.session.expired, then set STRIPE_WEBHOOK_SECRET to its signing secret. Set FRONTEND_URL to the deployed storefront origin without a trailing slash. Redeploy the backend. A sandbox key enables a separate card demo. Use only Stripe test card details. Test checkouts never mark real orders paid or clear the cart. Register the signing secret for the same mode as the server key. The return page also retrieves the session on the server. The storefront checks the account for enabled charges and active card payments. The production endpoint is https://feasto-vzg9.onrender.com/api/v1/order/webhook.

Only set STRIPE_UPI_ENABLED=true if Stripe has enabled UPI Checkout for your business country and account. Stripe-hosted UPI uses Stripe settlement and can confirm new payments automatically. India-based accounts currently use the direct UPI option. Direct transfers already sent to the personal UPI address still need merchant review.

## Pricing

The API uses MongoDB menu prices when there are any dishes. Keep config/menu.json in sync with the frontend fallback IDs, names and prices when editing the bundled menu. Delivery costs ₹10. The server rejects changed totals.
