const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });

const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  verifyToken: String,          // sha256 of the emailed token
  resetToken: String,           // sha256 of the emailed token
  resetExpires: Date,
}, { timestamps: true }));

const Ingredient = model('Ingredient', new Schema({
  category: { type: String, enum: ['base', 'sauce', 'cheese', 'veg'], required: true },
  name: { type: String, required: true },
  price: { type: Number, default: 0, min: 0 },       // INR added to a pizza
  qty: { type: Number, default: 0, min: 0 },
  threshold: { type: Number, default: Number(process.env.DEFAULT_THRESHOLD) || 20, min: 0 },
  lastAlertAt: Date,
}, { timestamps: true }));

// Ready-made varieties are just named recipes; price is always computed from ingredients
const Pizza = model('Pizza', new Schema({
  name: String, description: String,
  base: ref('Ingredient'), sauce: ref('Ingredient'), cheese: ref('Ingredient'),
  veggies: [ref('Ingredient')],
}));

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const Order = model('Order', new Schema({
  user: ref('User'),
  items: [{
    name: String, summary: String, qty: Number, price: Number,
    base: ref('Ingredient'), sauce: ref('Ingredient'), cheese: ref('Ingredient'), veggies: [ref('Ingredient')],
  }],
  total: Number,
  status: { type: String, enum: ['Pending Payment', ...STATUSES], default: 'Pending Payment' },
  paid: { type: Boolean, default: false },
  razorpayOrderId: { type: String, index: true },
  paymentId: String,
}, { timestamps: true }));

module.exports = { User, Ingredient, Pizza, Order, STATUSES };
