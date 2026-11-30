// Sends email through the shop's own mailbox (SMTP). Settings come from the environment.
import nodemailer from 'nodemailer';
import { EMAIL } from './contact';

// The live site needs the mailbox login too.
export const mailEnabled = () =>
  !!process.env.SMTP_HOST && (process.env.NODE_ENV !== 'production' || (!!process.env.SMTP_USER && !!process.env.SMTP_PASS));

let transport;
const connect = () => {
  if (transport) return transport;
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 465;
  const local = /^(localhost|127\.0\.0\.1)$/.test(host);
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && !local, // never send the password unencrypted
    ...(process.env.SMTP_USER && { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } }),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return transport;
};

// Returns true when the mail server accepted the message. Never throws, so an order never fails over email.
export async function sendMail({ to, name, subject, text, html, replyTo }) {
  if (!mailEnabled()) {
    console.warn(`Email is not set up, so "${subject}" was not sent.`);
    return false;
  }
  try {
    await connect().sendMail({
      from: process.env.MAIL_FROM || { name: 'Lidrah', address: EMAIL },
      to: { name: String(name || ''), address: String(to) }, // one recipient, whatever the text contains
      replyTo: replyTo ? { name: '', address: String(replyTo) } : EMAIL,
      subject,
      text,
      html,
    });
    return true;
  } catch (error) {
    console.error(`Could not send "${subject}": ${error.message}`);
    return false;
  }
}
