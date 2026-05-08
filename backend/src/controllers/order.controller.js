import mongoose from 'mongoose';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';

export async function createOrder(req, res, next) {
  try {
    const { userId, products, address, deliveryDate, paymentMethod, deliveryFee = 0 } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ success: false, message: 'Products must be a non-empty array' });
    }

    if (!address || typeof address !== 'string') {
      return res.status(400).json({ success: false, message: 'Address is required' });
    }

    if (!deliveryDate || typeof deliveryDate !== 'string') {
      return res.status(400).json({ success: false, message: 'Delivery date is required' });
    }

    if (!['card', 'cash'].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method' });
    }

    const deliveryFeeNum = Number(deliveryFee) || 0;
    if (deliveryFeeNum < 0) {
      return res.status(400).json({ success: false, message: 'Invalid delivery fee' });
    }

    for (const line of products) {
      if (
        !line ||
        !mongoose.isValidObjectId(line.productId) ||
        !Number.isInteger(line.quantity) ||
        line.quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: 'Each product must include valid productId and quantity >= 1',
        });
      }
    }

    const ids = products.map(p => p.productId);
    const dbProducts = await Product.find({ _id: { $in: ids } }).select('_id price');

    const uniqueIds = [...new Set(ids.map(String))];
    const dbProducts = await Product.find({ _id: { $in: uniqueIds } }).select('_id price');

    if (dbProducts.length !== uniqueIds.length) {
      return res.status(400).json({ success: false, message: 'One or more products not found' });
    }
    
    const priceById = new Map(dbProducts.map(p => [String(p._id), p.price]));
    const subTotal = products.reduce(
      (sum, p) => sum + (priceById.get(String(p.productId)) || 0) * p.quantity,
      0
    );
    const totalPrice = subTotal + deliveryFeeNum;

    const order = await Order.create({
      user: userId, // ✅ match schema
      products,
      totalPrice,
      address,
      deliveryDate,
      paymentMethod,
      status: 'confirmed',
    });

    const populated = await Order.findById(order._id)
      .populate('user', '-password')
      .populate('products.productId');

    return res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function getAllOrders(req, res, next) {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('user', '-password')
      .populate('products.productId');

    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
}

export async function getOrdersByUser(req, res, next) {
  try {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user id' });
    }

    const orders = await Order.find({ user: userId }) // ✅ consistent
      .sort({ createdAt: -1 })
      .populate('user', '-password')
      .populate('products.productId');

    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order id' });
    }

    const allowed = ['confirmed', 'packing', 'delivering', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const updated = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    )
      .populate('user', '-password')
      .populate('products.productId');

    if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}