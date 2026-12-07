import { createHmac, randomInt, timingSafeEqual } from "node:crypto"

export const REGISTER_OTP_TTL_MS = 15 * 60 * 1000
export const REGISTER_OTP_TTL_MINUTES = 15
export const REGISTER_OTP_RESEND_COOLDOWN_SECONDS = 60
export const REGISTER_OTP_COOLDOWN_COOKIE = "slangtech_register_otp_cooldown"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type SignedOtpPayload = {
  email: string
  otpHash: string
  exp: number
  issuedAt: number
}

function base64UrlEncode(value: string | Buffer): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

function base64UrlDecode(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/")
  const paddingLength = (4 - (padded.length % 4)) % 4
  return Buffer.from(`${padded}${"=".repeat(paddingLength)}`, "base64").toString("utf8")
}

function getOtpSecret(): string {
  const secret =
    process.env.AUTH_OTP_SECRET?.trim() ||
    process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim() ||
    process.env.SMTP_PASSWORD?.trim() ||
    process.env.SMTP_PASS?.trim()

  if (!secret) {
    throw new Error("Konfigurasi secret OTP belum tersedia di server.")
  }

  return secret
}

export function normalizeRegisterEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase()
}

export function isValidRegisterEmail(email: string): boolean {
  return EMAIL_PATTERN.test(normalizeRegisterEmail(email))
}

export function generateSixDigitOtp(): string {
  return String(randomInt(100000, 1000000))
}

function computeOtpHash(email: string, otp: string, exp: number): string {
  return base64UrlEncode(
    createHmac("sha256", getOtpSecret())
      .update(`register-otp:${email}:${otp}:${exp}`)
      .digest(),
  )
}

export function createSignedRegisterOtpToken(email: string, otp: string): {
  otpToken: string
  expiresAt: number
  issuedAt: number
} {
  const normalizedEmail = normalizeRegisterEmail(email)
  const issuedAt = Date.now()
  const expiresAt = issuedAt + REGISTER_OTP_TTL_MS
  const payload: SignedOtpPayload = {
    email: normalizedEmail,
    otpHash: computeOtpHash(normalizedEmail, otp, expiresAt),
    exp: expiresAt,
    issuedAt,
  }
  const encoded = base64UrlEncode(JSON.stringify(payload))
  const signature = base64UrlEncode(
    createHmac("sha256", getOtpSecret()).update(encoded).digest(),
  )

  return {
    otpToken: `${encoded}.${signature}`,
    expiresAt,
    issuedAt,
  }
}

export function verifySignedRegisterOtpToken(params: {
  email: string
  otp: string
  otpToken: string
}): { valid: true; email: string } | { valid: false; reason: string } {
  const normalizedEmail = normalizeRegisterEmail(params.email)
  const cleanOtp = params.otp.replace(/\D/g, "")

  if (!isValidRegisterEmail(normalizedEmail)) {
    return { valid: false, reason: "Format email tidak valid." }
  }

  if (cleanOtp.length !== 6) {
    return { valid: false, reason: "Masukkan 6 digit kode OTP." }
  }

  const [encoded, signature] = (params.otpToken || "").split(".")
  if (!encoded || !signature) {
    return { valid: false, reason: "Sesi OTP tidak valid. Silakan kirim ulang kode." }
  }

  const expectedSignature = base64UrlEncode(
    createHmac("sha256", getOtpSecret()).update(encoded).digest(),
  )
  const sigBuf = Buffer.from(signature)
  const expectedSigBuf = Buffer.from(expectedSignature)

  if (sigBuf.length !== expectedSigBuf.length || !timingSafeEqual(sigBuf, expectedSigBuf)) {
    return { valid: false, reason: "Sesi OTP tidak valid. Silakan kirim ulang kode." }
  }

  let payload: SignedOtpPayload
  try {
    payload = JSON.parse(base64UrlDecode(encoded)) as SignedOtpPayload
  } catch {
    return { valid: false, reason: "Sesi OTP tidak valid. Silakan kirim ulang kode." }
  }

  if (payload.email !== normalizedEmail) {
    return { valid: false, reason: "Email tidak cocok dengan kode OTP yang dikirim." }
  }

  if (Date.now() > payload.exp) {
    return {
      valid: false,
      reason: "Kode OTP sudah kedaluwarsa (lebih dari 15 menit). Silakan kirim ulang kode.",
    }
  }

  const expectedOtpHash = computeOtpHash(normalizedEmail, cleanOtp, payload.exp)
  const hashBuf = Buffer.from(payload.otpHash)
  const expectedHashBuf = Buffer.from(expectedOtpHash)

  if (hashBuf.length !== expectedHashBuf.length || !timingSafeEqual(hashBuf, expectedHashBuf)) {
    return { valid: false, reason: "Kode OTP tidak sesuai. Periksa kembali email kamu." }
  }

  return { valid: true, email: normalizedEmail }
}
