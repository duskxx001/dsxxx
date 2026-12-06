const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: Number, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
    color: { type: String, default: '' },
    sizeCm: { type: Number, default: null }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    shippingCost: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    coin: { type: String, required: true, uppercase: true, trim: true },
    cryptoAmount: { type: String, required: true },
    walletAddress: { type: String, required: true },
    txHash: { type: String, default: '', trim: true },
    network: { type: String, default: '', trim: true },
    shipping: {
      first: { type: String, required: true, trim: true },
      last: { type: String, required: true, trim: true },
      street: { type: String, required: true, trim: true },
      apt: { type: String, default: '', trim: true },
      zip: { type: String, required: true, trim: true },
      country: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      dial: { type: String, default: '', trim: true }
    },
    status: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'shipped', 'cancelled'],
      default: 'pending_payment'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
