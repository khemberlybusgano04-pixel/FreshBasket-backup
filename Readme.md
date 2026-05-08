# FreshBasket

## What changed (May 2026)

- **Removed promo codes**: promo UI + admin promo management are no longer part of the app.
- **Removed delivery zones**: delivery zone selection + admin delivery zones page are no longer part of the app.
- **Connected products + orders to MongoDB Atlas**:
  - Frontend now loads **products** from the backend (`GET /products`).
  - Frontend now creates and loads **orders** from the backend (`POST /orders`, `GET /orders`), and admin status updates call (`PATCH /orders/:id`).
- **Fixed `Checkout.jsx`**: removed promo + delivery zone dependencies and cleaned up confirmation rendering.
- **Checkout & cart fixes (May 2026)**:
  - **Checkout**: Delivery date min/max uses **local calendar dates** (not `toISOString()`), so the first step’s date field stays valid in all timezones. **Place order** errors from the API are shown on the review step instead of failing silently. **Card** payment requires filled card fields before “Review order”. **Empty cart** redirects to a short message with a link to the shop. Address is **trimmed** before sending.
  - **Cart / API**: `placeOrder` sends **integer** quantities and **string** `userId` / `productId` values so the backend validation (`Number.isInteger`, Mongo ObjectIds) succeeds.
  - **Cart merging**: `addToCart`, `updateCartQty`, and `removeFromCart` match product ids with `String(...)` so the same item from the API is never duplicated in the cart.
  - **Product detail**: Shows **“In your cart: N”** from shared cart state when you add items from the shop grid, so the detail page stays in sync. **StarRating** props were aligned with `StarRating.jsx` (`rating`, `interactive`, `onRate`). Review names work when the logged-in user only has `full_name` (e.g. after signup).

## Project structure

- **Frontend**: `fbfrontend-v2/` (Vite/React)
- **Backend**: `backend/` (Express + Mongoose)

### Code comments

- Main source files include a **short line at the top** explaining what that file is for (simple “what/why” only, not line-by-line noise).

## Environment variables

### Backend (`backend/.env`)

- **`MONGODB_URI`**: MongoDB Atlas connection string (recommended) or local MongoDB URI
  - Example: `mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority`
- **`PORT`**: default `5000`
- **`API_PREFIX`**: default `/api/v1`
- **`CORS_ORIGIN`**: comma-separated allowed origins (default `http://localhost:5173`)

### Frontend (`fbfrontend-v2/.env`)

- **`VITE_API_URL`**: backend base URL including API prefix
  - Default: `http://localhost:5000/api/v1`

## Run locally

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd fbfrontend-v2
npm install
npm run dev
```

## Notes

- Do **not** commit real credentials into `Readme.md` or any `.env` files.