// Checks the mailbox settings in .env by sending one test message.
//
//   node scripts/test-mail.js you@example.com
require('@next/env').loadEnvConfig(process.cwd(), false);
const nodemailer = require('nodemailer');

const to = process.argv[2];
const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass } = process.env;
const port = Number(process.env.SMTP_PORT) || 465;

(async () => {
  if (!to) throw new Error('Give an address to send to: node scripts/test-mail.js you@example.com');
  const missing = Object.entries({ SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new Error(`Fill in ${missing.join(', ')} in .env. Until then the site sends no email.`);
  const mail = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user, pass }, connectionTimeout: 10000 });
  await mail.verify(); // connects and signs in
  console.log(`Signed in to ${host}:${port} as ${user}`);
  await mail.sendMail({ from: process.env.MAIL_FROM || 'Lidrah <hello@lidrah.com>', to, subject: 'Lidrah mail test', text: 'The mail settings work.' });
  console.log(`Test message sent to ${to}. Check the inbox and spam folder.`);
})().catch((error) => {
  console.error(`Mail test failed: ${error.message}`);
  process.exit(1);
});
