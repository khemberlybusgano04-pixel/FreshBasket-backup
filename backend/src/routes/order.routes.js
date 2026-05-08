// Orders: create, list all, list by user id, PATCH status (see controller for validation).
import express from 'express';
import { createOrder, getAllOrders, getOrdersByUser, updateOrderStatus } from '../controllers/order.controller.js';

const router = express.Router();

// POST /api/orders (create order)
router.post('/', createOrder);

// GET /api/orders (get all orders)
router.get('/', getAllOrders);

// GET /api/orders/:userId (get orders of a user)
router.get('/:userId', getOrdersByUser);

// PATCH /api/orders/:id (update order status)
router.patch('/:id', updateOrderStatus);

export default router;

