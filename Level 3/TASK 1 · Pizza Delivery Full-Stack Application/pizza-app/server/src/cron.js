const cron = require('node-cron');
const { Ingredient, User } = require('./models');
const { sendMail } = require('./mail');

const DAY = 24 * 60 * 60 * 1000;

// Emails admins about items below their own threshold. Each item alerts at most once per 24h
// until it is restocked (admin.js clears lastAlertAt when qty >= threshold).
async function checkLowStock({ force = false } = {}) {
  const low = await Ingredient.find({ $expr: { $lt: ['$qty', '$threshold'] } });
  const due = low.filter((i) => force || !i.lastAlertAt || Date.now() - i.lastAlertAt.getTime() > DAY);
  if (!due.length) return { alerted: 0 };

  const to = process.env.ADMIN_EMAIL || (await User.find({ role: 'admin' })).map((u) => u.email).join(',');
  const rows = due.map((i) => `<tr><td>${i.category}</td><td>${i.name}</td><td>${i.qty}</td><td>${i.threshold}</td></tr>`).join('');
  await sendMail({
    to, subject: `Low stock: ${due.length} item${due.length > 1 ? 's' : ''} need restocking`,
    html: `<p>These items are below their threshold:</p><table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>Type</th><th>Item</th><th>In stock</th><th>Threshold</th></tr>${rows}</table>`,
  });
  await Ingredient.updateMany({ _id: { $in: due.map((i) => i._id) } }, { lastAlertAt: new Date() });
  return { alerted: due.length };
}

function startCron() {
  const expr = process.env.LOW_STOCK_CRON || '*/15 * * * *';
  cron.schedule(expr, () => checkLowStock().catch((e) => console.error('low-stock job failed', e)));
  console.log(`Low-stock job scheduled (${expr})`);
}

module.exports = { startCron, checkLowStock };
