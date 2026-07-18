import nodemailer from 'nodemailer'

const requiredSettings = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM']

export function isEmailConfigured() {
  return requiredSettings.every((setting) => Boolean(process.env[setting]))
}

export async function sendVerificationEmail({ email, name, code }) {
  if (!isEmailConfigured()) {
    throw new Error('Email service is not configured')
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Verify your marketplace email',
    text: `Hi ${name}, your marketplace verification code is ${code}. It expires in 10 minutes.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:32px;color:#10221c"><h1 style="color:#126c4c">Drone Marketplace</h1><p>Hi ${name},</p><p>Use this code to verify your email:</p><div style="font-size:32px;font-weight:800;letter-spacing:8px;padding:20px;background:#edfaf5;border-radius:12px;text-align:center">${code}</div><p>This code expires in 10 minutes. If you did not register on the marketplace, ignore this email.</p></div>`,
  })
}
