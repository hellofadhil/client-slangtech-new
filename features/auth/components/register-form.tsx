"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react"

import { GoogleAuthButton } from "@/features/auth/components/google-auth-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import { createAuthRedirectPath, getReturnToFromLocation } from "@/features/auth/services/auth-redirect"
import { cn } from "@/lib/utils"
import {
  getUserProfile,
  isProfileComplete,
  registerWithEmail,
  type UserSession,
} from "@/features/auth/services/firebase-auth"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

export function RegisterForm({ className, ...props }: React.ComponentProps<"div">) {
  const router = useRouter()
  const [returnTo, setReturnTo] = useState<string | null>(null)
  const [step, setStep] = useState<"credentials" | "otp">("credentials")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const [otp, setOtp] = useState("")
  const [otpToken, setOtpToken] = useState("")
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0)
  const [remainingOtpSeconds, setRemainingOtpSeconds] = useState(0)
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0)

  const [errorMessage, setErrorMessage] = useState("")
  const [infoMessage, setInfoMessage] = useState("")
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

  useEffect(() => {
    setReturnTo(getReturnToFromLocation())
  }, [])

  useEffect(() => {
    if (step !== "otp" || !otpExpiresAt) {
      return
    }

    const updateTimer = () => {
      const diff = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000))
      setRemainingOtpSeconds(diff)
    }

    updateTimer()
    const interval = window.setInterval(updateTimer, 1000)
    return () => window.clearInterval(interval)
  }, [step, otpExpiresAt])

  useEffect(() => {
    if (resendCooldownSeconds <= 0) {
      return
    }

    const timeout = window.setTimeout(() => {
      setResendCooldownSeconds((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearTimeout(timeout)
  }, [resendCooldownSeconds])

  const continueAfterGoogle = useCallback(
    async (session: UserSession) => {
      const nextPath = returnTo ?? getReturnToFromLocation()
      const existingProfile = await getUserProfile(session).catch(() => null)

      if (!isProfileComplete(existingProfile)) {
        router.push(createAuthRedirectPath("/profile/setup", nextPath))
        return
      }

      router.push(nextPath ?? "/home")
    },
    [returnTo, router],
  )

  const normalizedEmail = email.trim().toLowerCase()
  const isLengthValid = password.length >= 6
  const isMatch = confirmPassword.length > 0 && password === confirmPassword
  const isMismatch = confirmPassword.length > 0 && password !== confirmPassword
  const isOtpExpired = step === "otp" && otpExpiresAt > 0 && remainingOtpSeconds === 0

  const requestOtp = async (targetEmail: string) => {
    setErrorMessage("")
    setInfoMessage("")
    setIsSendingOtp(true)

    try {
      const response = await fetch("/api/auth/register-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      })
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean
        otpToken?: string
        expiresAt?: number
        resendAfterSeconds?: number
        retryAfterSeconds?: number
        error?: string
      } | null

      if (!response.ok || !data?.otpToken || !data.expiresAt) {
        if (data?.retryAfterSeconds) {
          setResendCooldownSeconds(data.retryAfterSeconds)
        }
        throw new Error(data?.error || "Kode OTP belum berhasil dikirim. Coba lagi.")
      }

      setOtp("")
      setOtpToken(data.otpToken)
      setOtpExpiresAt(data.expiresAt)
      setRemainingOtpSeconds(Math.max(0, Math.ceil((data.expiresAt - Date.now()) / 1000)))
      setResendCooldownSeconds(data.resendAfterSeconds ?? 60)
      setStep("otp")
      setInfoMessage(`Kode OTP 6 digit telah dikirim ke ${targetEmail}. Berlaku selama 15 menit.`)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Kode OTP belum berhasil dikirim. Coba lagi.",
      )
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleRequestOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage("")

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setErrorMessage("Gunakan alamat email aktif yang valid untuk menerima kode verifikasi OTP.")
      return
    }

    if (!isLengthValid) {
      setErrorMessage("Password minimal 6 karakter.")
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi password belum sesuai.")
      return
    }

    await requestOtp(normalizedEmail)
  }

  const handleVerifyAndRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage("")

    if (otp.replace(/\D/g, "").length !== 6) {
      setErrorMessage("Masukkan 6 digit kode OTP yang dikirim ke email kamu.")
      return
    }

    if (isOtpExpired) {
      setErrorMessage("Kode OTP sudah kedaluwarsa (lebih dari 15 menit). Silakan kirim ulang kode.")
      return
    }

    setIsVerifying(true)

    try {
      const verifyResponse = await fetch("/api/auth/register-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          otp,
          otpToken,
        }),
      })

      const verifyData = (await verifyResponse.json().catch(() => null)) as {
        ok?: boolean
        verifiedEmail?: string
        error?: string
      } | null

      if (!verifyResponse.ok || !verifyData?.ok || !verifyData.verifiedEmail) {
        throw new Error(verifyData?.error || "Kode OTP tidak valid.")
      }

      await registerWithEmail(verifyData.verifiedEmail, password, { rememberMe })
      const nextPath = returnTo ?? getReturnToFromLocation()
      router.push(createAuthRedirectPath("/profile/setup", nextPath))
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Pendaftaran belum berhasil. Silakan coba lagi.",
      )
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="flex flex-col items-center gap-3 text-center sm:items-start sm:text-left">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {step === "otp" ? "Verifikasi Email Kamu" : "Mulai Perjalanan Belajarmu"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {step === "otp" ? (
              <>
                Masukkan 6 digit kode OTP yang dikirim ke{" "}
                <strong className="text-foreground">{normalizedEmail}</strong>
              </>
            ) : (
              <>
                Sudah punya akun?{" "}
                <Link
                  href={createAuthRedirectPath("/login", returnTo)}
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Masuk di sini
                </Link>
              </>
            )}
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/95 p-3.5 text-xs sm:text-sm text-red-800 shadow-2xs"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden="true" />
          <div className="flex-1 leading-relaxed">
            <p className="font-semibold text-red-900">Pendaftaran Terkendala</p>
            <p className="text-xs text-red-700 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {infoMessage && !errorMessage && step === "otp" && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-brand-mint/60 p-3.5 text-xs sm:text-sm text-brand-green-deep">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">{infoMessage}</p>
        </div>
      )}

      {step === "credentials" ? (
        <>
          <GoogleAuthButton
            onSuccess={continueAfterGoogle}
            onError={setErrorMessage}
            label="Daftar Cepat dengan Google"
          />

          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/80" />
            </div>
            <div className="relative bg-card px-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              atau daftar dengan email
            </div>
          </div>

          <form onSubmit={handleRequestOtpSubmit} className="flex flex-col gap-4">
            <div className="space-y-1.5">
              <label htmlFor="register-email" className="block text-xs font-semibold text-foreground">
                Alamat Email Aktif
              </label>
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground/70" aria-hidden="true" />
                <Input
                  id="register-email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (errorMessage) setErrorMessage("")
                  }}
                  placeholder="nama@email.com"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="email"
                  required
                  className="h-11 pl-10 pr-3.5 text-sm bg-background/50 border-border/90 rounded-lg focus-visible:ring-primary/20 focus-visible:border-primary"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Kami akan mengirimkan kode OTP verifikasi (berlaku 15 menit) ke email ini.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-password" className="block text-xs font-semibold text-foreground">
                Password Baru
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground/70" aria-hidden="true" />
                <Input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (errorMessage) setErrorMessage("")
                  }}
                  placeholder="Minimal 6 karakter"
                  autoComplete="new-password"
                  required
                  className="h-11 pl-10 pr-11 text-sm bg-background/50 border-border/90 rounded-lg focus-visible:ring-primary/20 focus-visible:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              </div>

              <div className="flex items-center gap-1.5 pt-0.5 text-[11px]">
                <Check
                  className={cn(
                    "size-3.5 transition-colors",
                    isLengthValid ? "text-primary font-bold" : "text-muted-foreground/40",
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "transition-colors",
                    isLengthValid ? "text-primary font-medium" : "text-muted-foreground",
                  )}
                >
                  Minimal 6 karakter
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="block text-xs font-semibold text-foreground">
                Ulangi Password
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground/70" aria-hidden="true" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    if (errorMessage) setErrorMessage("")
                  }}
                  placeholder="Ketik ulang password di atas"
                  autoComplete="new-password"
                  required
                  className="h-11 pl-10 pr-11 text-sm bg-background/50 border-border/90 rounded-lg focus-visible:ring-primary/20 focus-visible:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
                  aria-label={showConfirmPassword ? "Sembunyikan konfirmasi password" : "Lihat konfirmasi password"}
                >
                  {showConfirmPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div className="flex items-center gap-1.5 pt-0.5 text-[11px]">
                  {isMatch ? (
                    <>
                      <Check className="size-3.5 text-primary" aria-hidden="true" />
                      <span className="text-primary font-medium">Password cocok</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="size-3.5 text-amber-600" aria-hidden="true" />
                      <span className="text-amber-600">Password belum sama</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-muted-foreground hover:text-foreground">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="size-4 rounded border-border text-primary focus:ring-primary/30 accent-primary"
                />
                <span>Ingat saya di perangkat ini</span>
              </label>
            </div>

            <Button
              type="submit"
              disabled={isSendingOtp || (confirmPassword.length > 0 && isMismatch)}
              className="mt-2 h-11 w-full rounded-lg bg-primary text-sm sm:text-base font-semibold text-white shadow-sm hover:bg-primary/90 transition-all active:scale-[0.99]"
            >
              {isSendingOtp ? (
                <div className="flex items-center gap-2">
                  <Spinner className="size-4" />
                  <span>Mengirim Kode OTP...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Mail className="size-4" aria-hidden="true" />
                  <span>Kirim Kode Verifikasi</span>
                </div>
              )}
            </Button>
          </form>
        </>
      ) : (
        <form onSubmit={handleVerifyAndRegister} className="flex flex-col gap-5">
          <div className="space-y-3">
            <label htmlFor="register-otp" className="block text-xs font-semibold text-foreground">
              Kode Verifikasi OTP (6 Digit)
            </label>
            <div className="flex justify-center">
              <InputOTP
                id="register-otp"
                maxLength={6}
                inputMode="numeric"
                pattern="^[0-9]+$"
                value={otp}
                onChange={(value) => {
                  setOtp(value.replace(/\D/g, ""))
                  if (errorMessage) setErrorMessage("")
                }}
                disabled={isVerifying || isSendingOtp}
                autoFocus
              >
                <InputOTPGroup className="gap-2">
                  {Array.from({ length: 6 }, (_, index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="h-12 w-11 rounded-lg border text-lg font-bold first:rounded-lg last:rounded-lg"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 font-medium",
                  isOtpExpired ? "text-red-600" : "text-muted-foreground",
                )}
              >
                <Clock className="size-3.5" aria-hidden="true" />
                {isOtpExpired
                  ? "Kode OTP kedaluwarsa"
                  : `Berlaku ${formatCountdown(remainingOtpSeconds)}`}
              </span>

              <button
                type="button"
                disabled={resendCooldownSeconds > 0 || isSendingOtp || isVerifying}
                onClick={() => void requestOtp(normalizedEmail)}
                className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className={cn("size-3.5", isSendingOtp && "animate-spin")} aria-hidden="true" />
                {resendCooldownSeconds > 0
                  ? `Kirim ulang (${resendCooldownSeconds}d)`
                  : "Kirim ulang kode"}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isVerifying || isSendingOtp || otp.length < 6 || isOtpExpired}
            className="h-11 w-full rounded-lg bg-primary text-sm sm:text-base font-semibold text-white shadow-sm hover:bg-primary/90 transition-all active:scale-[0.99]"
          >
            {isVerifying ? (
              <div className="flex items-center gap-2">
                <Spinner className="size-4" />
                <span>Memverifikasi &amp; Mendaftarkan...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <UserPlus className="size-4" aria-hidden="true" />
                <span>Verifikasi &amp; Daftar Akun</span>
              </div>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isVerifying || isSendingOtp}
            onClick={() => {
              setStep("credentials")
              setOtp("")
              setErrorMessage("")
              setInfoMessage("")
            }}
            className="h-11 w-full rounded-lg text-sm font-medium"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Ubah Email</span>
          </Button>
        </form>
      )}

      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        Dengan mendaftar, kamu menyetujui ketentuan belajar dan penyimpanan data profil di platform pembelajaran LKP SlangTech.
      </p>
    </div>
  )
}
