const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('./models');
const { sendMail } = require('./mail');
const { wrap, bad } = require('./middleware');

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const sign = (u) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const str = (v) => (typeof v === 'string' ? v : '');
const devVerificationUrl = (token) => !process.env.SMTP_HOST && process.env.NODE_ENV !== 'production'
  ? `${process.env.SERVER_URL}/api/auth/verify/${token}`
  : undefined;

router.post('/register', wrap(async (req, res) => {
  const name = str(req.body.name).trim(), email = str(req.body.email).trim().toLowerCase(), password = str(req.body.password);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8)
    throw bad('Enter your name, a valid email and a password of at least 8 characters');
  if (await User.findOne({ email })) throw bad('An account with this email already exists', 409);

  const token = crypto.randomBytes(32).toString('hex');
  // role is never read from the request: public sign-up can only create customers
  await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'user', verifyToken: sha(token) });
  const link = devVerificationUrl(token) || `${process.env.SERVER_URL}/api/auth/verify/${token}`;
  await sendMail({ to: email, subject: 'Verify your email', html: `<p>Hi ${name.replace(/[<>]/g, '')},</p><p><a href="${link}">Verify your email</a> to start ordering.</p>` });
  res.status(201).json({
    message: process.env.SMTP_HOST ? 'Check your inbox for a verification link' : 'Use the verification link below to activate your account',
    verificationUrl: devVerificationUrl(token),
  });
}));

router.post('/resend-verification', wrap(async (req, res) => {
  const email = str(req.body.email).trim().toLowerCase();
  const u = await User.findOne({ email, role: 'user', verified: false });
  let verificationUrl, devUrl;
  if (u) {
    const token = crypto.randomBytes(32).toString('hex');
    u.verifyToken = sha(token);
    await u.save();
    verificationUrl = `${process.env.SERVER_URL}/api/auth/verify/${token}`;
    devUrl = devVerificationUrl(token);
    await sendMail({ to: email, subject: 'Verify your email', html: `<p><a href="${verificationUrl}">Verify your email</a> to start ordering.</p>` });
  }
  res.json({
    message: 'If that account needs verification, a link has been sent',
    verificationUrl: devUrl,
  });
}));

router.get('/verify/:token', wrap(async (req, res) => {
  const u = await User.findOneAndUpdate({ verifyToken: sha(req.params.token) }, { verified: true, $unset: { verifyToken: 1 } });
  res.redirect(`${process.env.CLIENT_URL}/login?${u ? 'verified=1' : 'verified=0'}`);
}));

// Customers and admins sign in through separate endpoints; each rejects the other role.
const login = (role) => wrap(async (req, res) => {
  const u = await User.findOne({ email: str(req.body.email).trim().toLowerCase(), role });
  if (!u || !(await bcrypt.compare(str(req.body.password), u.password))) throw bad('Incorrect email or password', 401);
  if (!u.verified) throw bad('Verify your email first. Check your inbox for the link', 403);
  res.json({ token: sign(u), user: pub(u) });
});
router.post('/login', login('user'));
router.post('/admin/login', login('admin'));

router.post('/forgot-password', wrap(async (req, res) => {
  const u = await User.findOne({ email: str(req.body.email).trim().toLowerCase(), role: 'user' });
  if (u) {
    const token = crypto.randomBytes(32).toString('hex');
    u.resetToken = sha(token); u.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await u.save();
    const link = `${process.env.CLIENT_URL}/reset-password/${token}`;
    await sendMail({ to: u.email, subject: 'Reset your password', html: `<p><a href="${link}">Choose a new password</a>. This link works for one hour.</p>` });
  }
  res.json({ message: 'If that email has an account, a reset link is on its way' }); // same reply either way
}));

router.post('/reset-password/:token', wrap(async (req, res) => {
  const password = str(req.body.password);
  if (password.length < 8) throw bad('Use a password of at least 8 characters');
  const u = await User.findOne({ resetToken: sha(req.params.token), resetExpires: { $gt: new Date() } });
  if (!u) throw bad('This reset link is invalid or has expired. Request a new one');
  u.password = await bcrypt.hash(password, 12);
  u.resetToken = undefined; u.resetExpires = undefined;
  await u.save();
  res.json({ message: 'Password updated. You can sign in now' });
}));

module.exports = router;
