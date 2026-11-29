# Ember & Crust: pizza ordering and inventory platform

React (Vite) · Node/Express · MongoDB · Razorpay (test mode) · node-cron · Nodemailer

## Run it
Prerequisites: Node 18+, a running MongoDB, and Razorpay test credentials. The example configuration uses a local MongoDB database at `mongodb://127.0.0.1:27017/ember-and-crust`.

```bash
# 1. API
cd server
cp .env.example .env        # only if you do not already have a server/.env
# Set a strong JWT_SECRET, Razorpay test keys, and admin credentials in .env
npm install
npm run seed                # adds the menu, inventory and initial admin account
npm run dev                 # http://localhost:5000

# 2. Web app (second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Check the API and MongoDB connection at `http://localhost:5000/api/health`; it returns `200` when the database is connected. Vite proxies `/api` requests to the local API.

Emails: with `SMTP_HOST` empty, verification, reset and low-stock emails are printed in the server console. Use Mailtrap, Gmail app password or any SMTP for real delivery.

## Try the full flow
1. Register at `/register`, open the verification link (console or inbox), sign in.
2. Add a ready-made pizza from the menu, or use **Build your own** (base, sauce, cheese, vegetables), then open **Your order**.
3. Pay with Razorpay test mode (any test card or UPI, then choose **Success**). The order appears on the dashboard as *Order Received*.
4. Admin signs in at `/admin/login` (not linked from the customer UI). On **Orders**, change the status; the customer's dashboard updates within 5 seconds.
5. **Inventory** shows stock dropping per order. Edit stock and alert thresholds there. Press **Run stock check now** to trigger the cron job's email immediately.

## Checklist mapping
| Requirement | Where |
|---|---|
| Registration + email verification | `server/src/auth.js` (`/register`, `/verify/:token`) |
| JWT login | `/login`, `auth()` in `middleware.js` |
| Forgot password | `/forgot-password`, `/reset-password/:token` (hashed, 1 hour token) |
| Menu, 4-step builder | `client/src/pages/Shop.jsx` (`Dashboard`, `Builder`) |
| Summary + Razorpay | `Summary`, `shop.js` (`/orders/checkout`, `/orders/verify`) |
| Live status | `usePoll` (5 s) on both dashboards |
| Separate admin login | `/auth/admin/login`; sign-up can only create `user` roles; admin is created by `seed.js` |
| Inventory, manual update, auto decrement | `admin.js`, decrement in `/orders/verify` |
| Low-stock email | `cron.js` (node-cron, per-item threshold, once per 24h until restocked) |

## Design decisions worth knowing
- **Prices are computed on the server** from ingredient IDs; the client never sends a price.
- **Payment is verified with Razorpay's HMAC signature** before an order is marked paid, and the `paid:false` filter makes stock decrement happen exactly once even if verify is called twice.
- Stock is checked at checkout and decremented at payment. Two customers racing for the last unit could both pass the check; for a larger deployment, reserve stock at checkout and release it on expiry.
- Order status is on the order document, so polling is stateless. Swap `usePoll` for Socket.IO if you want push updates.
- Production: serve the built client (`npm run build`) behind HTTPS, set strong secrets, and use a real SMTP provider.
