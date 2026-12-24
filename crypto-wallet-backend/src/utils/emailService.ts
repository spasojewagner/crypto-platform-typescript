import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | undefined;

export async function sendVerificationEmail(email: string, code: string): Promise<void> {
  const { EMAIL_USER: user, EMAIL_PASS: pass } = process.env;
  if (!user || !pass) throw new Error('EMAIL_USER and EMAIL_PASS are not set');

  transporter ??= nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  await transporter.sendMail({
    from: `"RAVEN" <${user}>`,
    to: email,
    subject: `${code} is your RAVEN code`,
    text: `Your code is ${code}. It works for two minutes.\n\nIf you didn't ask for it, you can ignore this email.`,
  });
}
