import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import {
  createSignedRegisterOtpToken,
  generateSixDigitOtp,
  isValidRegisterEmail,
  normalizeRegisterEmail,
  REGISTER_OTP_COOLDOWN_COOKIE,
  REGISTER_OTP_RESEND_COOLDOWN_SECONDS,
  REGISTER_OTP_TTL_MINUTES,
} from "@/lib/auth/register-otp"

export const runtime = "nodejs"

function getRequiredSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim()
  const port = Number(process.env.SMTP_PORT || "465")
  const secure = (process.env.SMTP_SECURE ?? "true") === "true"
  const user = process.env.SMTP_USER?.trim()
  const pass = (process.env.SMTP_PASSWORD || process.env.SMTP_PASS)?.trim()
  const from = process.env.EMAIL_FROM?.trim() || (user ? `LKP SlangTech <${user}>` : "")

  if (!host || !Number.isFinite(port) || port <= 0 || !user || !pass || !from) {
    throw new Error("Konfigurasi SMTP email belum lengkap di server.")
  }

  return { host, port, secure, auth: { user, pass }, from }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { email?: string } | null
    const email = normalizeRegisterEmail(body?.email ?? "")

    if (!isValidRegisterEmail(email)) {
      return NextResponse.json(
        { error: "Masukkan alamat email aktif yang valid untuk menerima kode OTP." },
        { status: 400 },
      )
    }

    const cookieStore = await cookies()
    const cooldownRaw = cookieStore.get(REGISTER_OTP_COOLDOWN_COOKIE)?.value
    const cooldownUntil = cooldownRaw ? Number(cooldownRaw) : 0
    if (Number.isFinite(cooldownUntil) && cooldownUntil > Date.now()) {
      const remainingSeconds = Math.max(1, Math.ceil((cooldownUntil - Date.now()) / 1000))
      return NextResponse.json(
        {
          error: `Tunggu ${remainingSeconds} detik sebelum mengirim ulang kode OTP.`,
          retryAfterSeconds: remainingSeconds,
        },
        { status: 429 },
      )
    }

    const smtpConfig = getRequiredSmtpConfig()
    const otp = generateSixDigitOtp()
    const { otpToken, expiresAt } = createSignedRegisterOtpToken(email, otp)

    const nodemailer = await import("nodemailer")
    const transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      auth: smtpConfig.auth,
    })

    const safeEmail = escapeHtml(email)
    const spacedOtp = otp.split("").join(" ")

    await transporter.sendMail({
      from: smtpConfig.from,
      to: email,
      subject: `${otp} adalah kode verifikasi pendaftaran LKP SlangTech`,
      text: [
        "Halo,",
        "",
        `Gunakan kode OTP berikut untuk memverifikasi pendaftaran akun LKP SlangTech dengan email ${email}:`,
        "",
        otp,
        "",
        `Kode ini berlaku selama ${REGISTER_OTP_TTL_MINUTES} menit. Jangan bagikan kode ini kepada siapa pun.`,
        "",
        "Jika kamu tidak merasa mendaftar di LKP SlangTech, abaikan email ini.",
        "",
        "LKP SlangTech",
      ].join("\n"),
      html: `
        <div style="font-family:Arial,sans-serif;color:#111827;line-height:1.6;max-width:520px">
          <h1 style="margin:0 0 12px;color:#087A35;font-size:22px">Verifikasi Email Pendaftaran</h1>
          <p>Halo,</p>
          <p>Gunakan kode OTP berikut untuk menyelesaikan pendaftaran akun LKP SlangTech dengan email <strong>${safeEmail}</strong>:</p>
          <div style="margin:20px 0;padding:18px;border:1px solid #D1FAE5;border-radius:10px;background:#F0FDF4;text-align:center">
            <p style="margin:0;font-size:30px;font-weight:800;letter-spacing:6px;color:#075F38;font-family:monospace">
              ${spacedOtp}
            </p>
          </div>
          <p style="font-size:14px;color:#374151">
            Kode ini berlaku selama <strong>${REGISTER_OTP_TTL_MINUTES} menit</strong>. Demi keamanan akun, jangan bagikan kode ini kepada siapa pun.
          </p>
          <p style="margin-top:20px;font-size:12px;color:#6B7280">
            Jika kamu tidak merasa mendaftar di LKP SlangTech, abaikan email ini.<br />
            LKP SlangTech
          </p>
        </div>
      `,
    })

    const nextCooldownUntil = Date.now() + REGISTER_OTP_RESEND_COOLDOWN_SECONDS * 1000
    const response = NextResponse.json({
      ok: true,
      email,
      otpToken,
      expiresAt,
      expiresInMinutes: REGISTER_OTP_TTL_MINUTES,
      resendAfterSeconds: REGISTER_OTP_RESEND_COOLDOWN_SECONDS,
    })

    response.cookies.set(REGISTER_OTP_COOLDOWN_COOKIE, String(nextCooldownUntil), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: REGISTER_OTP_RESEND_COOLDOWN_SECONDS,
    })

    return response
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Kode OTP belum berhasil dikirim. Coba lagi.",
      },
      { status: 500 },
    )
  }
}
