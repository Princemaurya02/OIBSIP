const nodemailer = require('nodemailer');

const transporter = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    })
  : null;

async function sendMail({ to, subject, html }) {
  if (!transporter) {
    console.log(`\n[mail:dev] to=${to}\nsubject=${subject}\n${html.replace(/<[^>]+>/g, ' ')}\n`);
    return;
  }
  await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html });
}

module.exports = { sendMail };
