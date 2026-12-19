import * as nodemailer from 'nodemailer';
import { env } from './env';

let transporter: nodemailer.Transporter | null = null;

export function mailEnabled(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function getTransporter(): nodemailer.Transporter | null {
  if (!mailEnabled()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
}

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const transport = getTransporter();
  if (!transport) {
    console.warn(`[mail] SMTP tənzimlənməyib, e-poçat göndərilmədi: ${subject}`);
    return;
  }
  await transport.sendMail({ from: env.SMTP_FROM || env.SMTP_USER, to, subject, text });
}
