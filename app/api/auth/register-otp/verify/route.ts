import { NextResponse } from "next/server"
import { verifySignedRegisterOtpToken } from "@/lib/auth/register-otp"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: string
      otp?: string
      otpToken?: string
    } | null

    if (!body?.email || !body?.otp || !body?.otpToken) {
      return NextResponse.json(
        { error: "Email, kode OTP, dan sesi verifikasi wajib diisi." },
        { status: 400 },
      )
    }

    const result = verifySignedRegisterOtpToken({
      email: body.email,
      otp: body.otp,
      otpToken: body.otpToken,
    })

    if (!result.valid) {
      return NextResponse.json({ error: result.reason }, { status: 400 })
    }

    return NextResponse.json({
      ok: true,
      verifiedEmail: result.email,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Verifikasi kode OTP belum berhasil.",
      },
      { status: 500 },
    )
  }
}
