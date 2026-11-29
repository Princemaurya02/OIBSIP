const router = require('express').Router();
const { Ingredient, Order, STATUSES } = require('./models');
const { auth, wrap, bad } = require('./middleware');
const { checkLowStock } = require('./cron');

router.use(auth('admin'));

router.get('/inventory', wrap(async (req, res) => {
  res.json(await Ingredient.find().sort({ category: 1, name: 1 }));
}));

router.patch('/inventory/:id', wrap(async (req, res) => {
  const set = {};
  for (const k of ['qty', 'threshold']) {
    if (req.body[k] === undefined) continue;
    const n = Number(req.body[k]);
    if (!Number.isInteger(n) || n < 0) throw bad(`${k} must be a whole number, 0 or more`);
    set[k] = n;
  }
  const item = await Ingredient.findById(req.params.id);
  if (!item) throw bad('Item not found', 404);
  Object.assign(item, set);
  if (item.qty >= item.threshold) item.lastAlertAt = undefined; // restocked: re-arm the alert
  await item.save();
  res.json(item);
}));

router.get('/orders', wrap(async (req, res) => {
  res.json(await Order.find({ paid: true }).sort({ createdAt: -1 }).limit(100).populate('user', 'name email'));
}));

router.patch('/orders/:id/status', wrap(async (req, res) => {
  if (!STATUSES.includes(req.body.status)) throw bad('Unknown status');
  const o = await Order.findOneAndUpdate({ _id: req.params.id, paid: true }, { status: req.body.status }, { new: true });
  if (!o) throw bad('Order not found', 404);
  res.json(o);
}));

// Lets an admin trigger the scheduled job on demand (handy for demos)
router.post('/low-stock-check', wrap(async (req, res) => res.json(await checkLowStock({ force: true }))));

module.exports = router;
