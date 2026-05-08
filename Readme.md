# FreshBasket

## What changed (May 2026)

- **Removed promo codes**: promo UI + admin promo management are no longer part of the app.
- **Removed delivery zones**: delivery zone selection + admin delivery zones page are no longer part of the app.
- **Connected products + orders to MongoDB Atlas**:
  - Frontend now loads **products** from the backend (`GET /products`).
  - Frontend now creates and loads **orders** from the backend (`POST /orders`, `GET /orders`), and admin status updates call (`PATCH /orders/:id`).
- **Fixed `Checkout.jsx`**: removed promo + delivery zone dependencies and cleaned up confirmation rendering.

## Project structure

- **Frontend**: `fbfrontend-v2/` (Vite/React)
- **Backend**: `backend/` (Express + Mongoose)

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