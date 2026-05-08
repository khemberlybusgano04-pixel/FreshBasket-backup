// One order: user ref, line items (productId + quantity), totals and delivery meta.
import mongoose from 'mongoose';

const orderProductSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    products: {
      type: [orderProductSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Products must be a non-empty array',
      },
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryDate: {
      type: String,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'cash'],
      required: true,
    },
    status: {
      type: String,
      enum: ['confirmed', 'packing', 'delivering', 'delivered', 'cancelled'],
      default: 'confirmed',
      index: true,
    },
  },
  {
    timestamps: true, // ✅ adds createdAt & updatedAt automatically
  }
);

export default mongoose.model('Order', orderSchema);