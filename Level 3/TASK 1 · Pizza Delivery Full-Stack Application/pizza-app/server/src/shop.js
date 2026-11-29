const router = require('express').Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { Ingredient, Pizza, Order } = require('./models');
const { auth, wrap, bad } = require('./middleware');

const rzp = () => new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
const idsOf = (r) => [r.base, r.sauce, r.cheese, ...(r.veggies || [])].map(String);

// Turns a cart line (ready-made pizzaId or custom recipe) into a validated, server-priced recipe.
async function resolve(line) {
  let recipe, name;
  if (line.pizzaId) {
    const p = await Pizza.findById(line.pizzaId);
    if (!p) throw bad('That pizza is no longer on the menu');
    recipe = { base: p.base, sauce: p.sauce, cheese: p.cheese, veggies: p.veggies }; name = p.name;
  } else if (line.custom) {
    recipe = line.custom; name = 'Custom pizza';
  } else throw bad('Invalid item');

  const veggies = [...new Set((recipe.veggies || []).map(String))];
  const ids = idsOf({ ...recipe, veggies });
  const found = await Ingredient.find({ _id: { $in: ids } });
  const by = Object.fromEntries(found.map((i) => [i.id, i]));
  const ok = (id, cat) => by[String(id)] && by[String(id)].category === cat;
  if (!ok(recipe.base, 'base') || !ok(recipe.sauce, 'sauce') || !ok(recipe.cheese, 'cheese') || !veggies.every((v) => ok(v, 'veg')))
    throw bad('One of the chosen ingredients is not valid');
  const ings = ids.map((id) => by[id]);
  return {
    name, ings, veggies,
    base: recipe.base, sauce: recipe.sauce, cheese: recipe.cheese,
    price: ings.reduce((s, i) => s + i.price, 0),
    summary: [by[recipe.base].name, by[recipe.sauce].name, by[recipe.cheese].name, ...veggies.map((v) => by[v].name)].join(', '),
  };
}

router.get('/ingredients', wrap(async (req, res) => {
  const list = await Ingredient.find().sort({ category: 1, name: 1 });
  res.json(list.map((i) => ({ id: i.id, category: i.category, name: i.name, price: i.price, inStock: i.qty > 0 })));
}));

router.get('/pizzas', wrap(async (req, res) => {
  const pizzas = await Pizza.find().populate('base sauce cheese veggies');
  res.json(pizzas.map((p) => {
    const ings = [p.base, p.sauce, p.cheese, ...p.veggies];
    return {
      id: p.id, name: p.name, description: p.description,
      price: ings.reduce((s, i) => s + i.price, 0),
      summary: ings.map((i) => i.name).join(', '),
      available: ings.every((i) => i.qty > 0),
    };
  }));
}));

router.post('/orders/checkout', auth('user'), wrap(async (req, res) => {
  const lines = req.body.items;
  if (!Array.isArray(lines) || !lines.length || lines.length > 20) throw bad('Your order is empty');
  const items = [], need = {};
  for (const l of lines) {
    const qty = Number(l.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw bad('Quantity must be between 1 and 10');
    const r = await resolve(l);
    r.ings.forEach((i) => { need[i.id] = (need[i.id] || 0) + qty; });
    items.push({ name: r.name, summary: r.summary, qty, price: r.price, base: r.base, sauce: r.sauce, cheese: r.cheese, veggies: r.veggies });
  }
  const stock = await Ingredient.find({ _id: { $in: Object.keys(need) } });
  const short = stock.find((i) => i.qty < need[i.id]);
  if (short) throw bad(`${short.name} just ran out. Please choose something else`, 409);

  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const order = await Order.create({ user: req.user.id, items, total });
  const rp = await rzp().orders.create({ amount: Math.round(total * 100), currency: 'INR', receipt: order.id });
  order.razorpayOrderId = rp.id;
  await order.save();
  res.json({ orderId: order.id, razorpayOrderId: rp.id, amount: rp.amount, currency: rp.currency, keyId: process.env.RAZORPAY_KEY_ID });
}));

// Called by the browser after Razorpay's "Success". The signature proves the payment is genuine.
router.post('/orders/verify', auth('user'), wrap(async (req, res) => {
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = req.body;
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${oid}|${pid}`).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(sig || ''));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw bad('We could not verify this payment', 400);

  // paid:false in the filter makes this idempotent: stock is only decremented once per order
  const order = await Order.findOneAndUpdate(
    { razorpayOrderId: oid, user: req.user.id, paid: false },
    { paid: true, paymentId: pid, status: 'Order Received' }, { new: true });
  if (!order) {
    const done = await Order.findOne({ razorpayOrderId: oid, user: req.user.id, paid: true });
    if (done) return res.json({ order: done });
    throw bad('Order not found', 404);
  }

  const need = {};
  order.items.forEach((it) => idsOf(it).forEach((id) => { need[id] = (need[id] || 0) + it.qty; }));
  await Ingredient.bulkWrite(Object.entries(need).map(([id, n]) => ({ updateOne: { filter: { _id: id }, update: { $inc: { qty: -n } } } })));
  await Ingredient.updateMany({ qty: { $lt: 0 } }, { $set: { qty: 0 } });
  res.json({ order });
}));

router.get('/orders/mine', auth('user'), wrap(async (req, res) => {
  const orders = await Order.find({ user: req.user.id, paid: true }).sort({ createdAt: -1 }).limit(20);
  res.json(orders);
}));

module.exports = router;
