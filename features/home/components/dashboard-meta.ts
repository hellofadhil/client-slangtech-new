import {
  BookOpen,
  CalendarClock,
  Home as HomeIcon,
  UserRound,
  Wallet,
} from "lucide-react"

import { emptyProfileInput } from "@/features/auth/components/profile-form"
import {
  type ClassEnrollment,
  type EnrollmentScheduleSession,
  type EnrollmentStatus,
  type EventEnrollment,
  type EventEnrollmentPaymentStatus,
  type RescheduleRequestStatus,
} from "@/features/enrollments/services/enrollments"
import {
  type UserProfile,
  type UserProfileInput,
  type UserSession,
} from "@/features/auth/services/firebase-auth"

export type GuardState = "checking" | "redirecting" | "ready"
export type DashboardView = "home" | "payments" | "classes" | "events" | "profile"
export type DashboardEnrollment = ClassEnrollment | EventEnrollment

export const MAX_UPLOAD_FILE_SIZE = Math.floor(1.5 * 1024 * 1024)
export const ENROLLMENT_ACTIVE_TAB_REFRESH_THROTTLE_MS = 2_000

export const VALID_DASHBOARD_VIEWS: ReadonlyArray<DashboardView> = [
  "home",
  "payments",
  "classes",
  "events",
  "profile",
]

export const studentNavItems = [
  {
    id: "home" as const,
    label: "Home",
    description: "Ringkasan belajar",
    icon: HomeIcon,
  },
  {
    id: "payments" as const,
    label: "Payment",
    description: "Status pembayaran",
    icon: Wallet,
  },
  {
    id: "classes" as const,
    label: "Class",
    description: "Kelas & jadwal",
    icon: BookOpen,
  },
  {
    id: "events" as const,
    label: "Event",
    description: "Event & absensi",
    icon: CalendarClock,
  },
  {
    id: "profile" as const,
    label: "Profile",
    description: "Akun learner",
    icon: UserRound,
  },
] as const satisfies ReadonlyArray<{
  id: DashboardView
  label: string
  description: string
  icon: typeof HomeIcon
}>

export const teacherNavItems = [
  {
    id: "home" as const,
    label: "Overview",
    description: "Jadwal terdekat",
    icon: HomeIcon,
  },
  {
    id: "classes" as const,
    label: "Jadwal Mengajar",
    description: "Jadwal dari Admin",
    icon: CalendarClock,
  },
  {
    id: "profile" as const,
    label: "Profil Guru",
    description: "Informasi pengajar",
    icon: UserRound,
  },
] as const satisfies ReadonlyArray<{
  id: DashboardView
  label: string
  description: string
  icon: typeof HomeIcon
}>

export function getNavItems(isTeacher?: boolean) {
  return isTeacher ? teacherNavItems : studentNavItems
}

export const enrollmentStatusMeta: Record<
  EnrollmentStatus,
  {
    label: string
    className: string
  }
> = {
  waiting_payment_confirmation: {
    label: "Menunggu pembayaran",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  confirmed: {
    label: "Aktif",
    className: "border-primary/20 bg-brand-mint text-primary",
  },
  cancelled: {
    label: "Dibatalkan",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  completed: {
    label: "Finish",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
}

export const eventEnrollmentStatusMeta: Record<
  EventEnrollment["status"],
  {
    label: string
    className: string
  }
> = {
  registered: {
    label: "Terdaftar",
    className: "border-primary/20 bg-brand-mint text-primary",
  },
  waiting_payment_confirmation: {
    label: "Menunggu pembayaran",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  confirmed: {
    label: "Terkonfirmasi",
    className: "border-primary/20 bg-brand-mint text-primary",
  },
  cancelled: {
    label: "Dibatalkan",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  completed: {
    label: "Finish",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
}

export const paymentStatusMeta: Record<
  EventEnrollmentPaymentStatus,
  {
    label: string
    className: string
  }
> = {
  not_required: {
    label: "Gratis",
    className: "border-primary/20 bg-brand-mint text-primary",
  },
  waiting_confirmation: {
    label: "Menunggu konfirmasi",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  pending: {
    label: "Pending gateway",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  paid: {
    label: "Lunas",
    className: "border-primary/20 bg-brand-mint text-primary",
  },
  failed: {
    label: "Gagal",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  expired: {
    label: "Expired",
    className: "border-slate-200 bg-slate-50 text-slate-700",
  },
}

export const rescheduleStatusMeta: Record<
  RescheduleRequestStatus,
  {
    label: string
    className: string
  }
> = {
  pending_admin_approval: {
    label: "Menunggu approve admin",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  approved: {
    label: "Disetujui",
    className: "border-primary/20 bg-brand-mint text-primary",
  },
  rejected: {
    label: "Ditolak",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  cancelled: {
    label: "Dibatalkan",
    className: "border-slate-200 bg-slate-50 text-slate-700",
  },
}

export const sessionStatusLabels: Record<string, string> = {
  scheduled: "Terjadwal",
  ongoing: "Berlangsung",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  rescheduled: "Dijadwal Ulang",
}

export function getSessionStatusLabel(status: string) {
  return sessionStatusLabels[status] ?? status
}

export function isEventEnrollment(enrollment: DashboardEnrollment): enrollment is EventEnrollment {
  return "eventSnapshot" in enrollment
}

export function formatPrice(value: number) {
  if (value <= 0) {
    return "Gratis"
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatScheduleDate(value: string, timezone = "Asia/Jakarta") {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "-"
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone,
  }).format(date)
}

export function formatScheduleDay(value: string, timezone = "Asia/Jakarta") {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "-"
  }

  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: timezone,
  }).format(date)
}

export function formatScheduleTime(value: string, timezone = "Asia/Jakarta") {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "-"
  }

  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  }).format(date)
}

export function getAttendanceWindow(value: string) {
  const startsAt = new Date(value)

  if (Number.isNaN(startsAt.getTime())) {
    return {
      isOpen: false,
      reason: "Jadwal sesi belum valid.",
      closesAt: null,
    }
  }

  const now = Date.now()
  const startsAtTime = startsAt.getTime()
  const closesAt = new Date(startsAtTime + 3 * 24 * 60 * 60 * 1000)

  if (now < startsAtTime) {
    return {
      isOpen: false,
      reason: "Absensi belum dibuka. Absensi bisa dilakukan pada hari sesi dimulai.",
      closesAt,
    }
  }

  if (now > closesAt.getTime()) {
    return {
      isOpen: false,
      reason: "Periode absensi sesi ini sudah ditutup.",
      closesAt,
    }
  }

  return {
    isOpen: true,
    reason: "",
    closesAt,
  }
}

export function toIsoDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "" : date.toISOString()
}

export function getNextSession(sessions: EnrollmentScheduleSession[]) {
  const now = Date.now()
  const activeSessions = sessions
    .filter((session) => session.status !== "cancelled" && session.status !== "completed")
    .sort((firstSession, secondSession) => {
      return new Date(firstSession.startsAt).getTime() - new Date(secondSession.startsAt).getTime()
    })

  return (
    activeSessions.find((session) => new Date(session.startsAt).getTime() >= now) ??
    activeSessions[0] ??
    null
  )
}

export function getFirstName(profile: UserProfile | null, session: UserSession | null) {
  const fallback = profile?.role === "teacher" ? "Guru" : "Learner"
  const displayName = profile?.nickname || profile?.fullName || session?.displayName || session?.email || fallback
  return displayName.split(" ")[0]
}

export function getPaymentMethodLabel(enrollment: DashboardEnrollment) {
  if (enrollment.payment.method === "free") {
    return "Gratis"
  }

  return enrollment.payment.method === "manual" ? "Manual Payment" : "Payment Gateway"
}

export function getPaymentDescription(status: EventEnrollmentPaymentStatus) {
  if (status === "not_required") {
    return "Program ini tidak membutuhkan pembayaran."
  }

  if (status === "paid") {
    return "Pembayaran sudah dikonfirmasi oleh admin."
  }

  if (status === "waiting_confirmation" || status === "pending") {
    return "Admin sedang memverifikasi pembayaran kamu."
  }

  if (status === "failed") {
    return "Pembayaran belum berhasil diverifikasi."
  }

  return "Batas waktu pembayaran sudah berakhir."
}

export function getPaymentReferenceDate(enrollment: DashboardEnrollment) {
  if (enrollment.payment.method === "free") {
    return enrollment.createdAt || enrollment.updatedAt
  }

  if (enrollment.payment.method === "manual") {
    return enrollment.payment.manual.uploadedAt || enrollment.updatedAt
  }

  return enrollment.updatedAt
}

export function getEnrollmentDisplayName(enrollment: DashboardEnrollment) {
  return isEventEnrollment(enrollment)
    ? enrollment.eventSnapshot.displayName
    : enrollment.classSnapshot.displayName
}

export function getEnrollmentSelectedPrice(enrollment: DashboardEnrollment) {
  return isEventEnrollment(enrollment)
    ? enrollment.eventSnapshot.selectedPrice
    : enrollment.classSnapshot.selectedPrice
}

export function getActiveClassEnrollments(enrollments: ClassEnrollment[]) {
  return enrollments.filter((enrollment) => enrollment.status !== "cancelled")
}

export function getEventTrainerNames(enrollment: EventEnrollment) {
  const names = enrollment.eventSnapshot.trainers.map((trainer) => trainer.name).filter(Boolean)
  return names.length > 0 ? names.join(", ") : "Trainer segera diumumkan"
}

export function getGoogleCalendarUrl({
  title,
  description,
  startsAt,
  endsAt,
  meetingUrl,
}: {
  title: string
  description: string
  startsAt: string
  endsAt: string
  meetingUrl?: string
}) {
  const formatGCalDate = (dateString: string) => {
    const d = new Date(dateString)
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
  }

  const start = formatGCalDate(startsAt)
  const end = endsAt ? formatGCalDate(endsAt) : start
  const details = meetingUrl
    ? `${description}\n\nLink Pertemuan: ${meetingUrl}`
    : description

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${end}`,
    details,
    location: meetingUrl || "Online Class",
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function createProfileInput(profile: UserProfile | null, session: UserSession | null): UserProfileInput {
  return {
    ...emptyProfileInput,
    fullName: profile?.fullName || session?.displayName || "",
    nickname: profile?.nickname || "",
    phoneCountryCode: profile?.phoneCountryCode || "+62",
    phoneNationalNumber: profile?.phoneNationalNumber || "",
    phoneNumber: profile?.phoneNumber || "",
    email: profile?.email || session?.email || "",
    birthDate: profile?.birthDate || "",
    birthPlace: profile?.birthPlace || "",
    ktpStreet: profile?.ktpStreet || "",
    ktpProvinceId: profile?.ktpProvinceId || "",
    ktpProvinceName: profile?.ktpProvinceName || "",
    ktpRegencyId: profile?.ktpRegencyId || "",
    ktpRegencyName: profile?.ktpRegencyName || "",
    ktpDistrictId: profile?.ktpDistrictId || "",
    ktpDistrictName: profile?.ktpDistrictName || "",
    ktpVillageId: profile?.ktpVillageId || "",
    ktpVillageName: profile?.ktpVillageName || "",
    ktpAddress: profile?.ktpAddress || "",
    domicileSameAsKtp: profile?.domicileSameAsKtp || false,
    domicileStreet: profile?.domicileStreet || "",
    domicileProvinceId: profile?.domicileProvinceId || "",
    domicileProvinceName: profile?.domicileProvinceName || "",
    domicileRegencyId: profile?.domicileRegencyId || "",
    domicileRegencyName: profile?.domicileRegencyName || "",
    domicileDistrictId: profile?.domicileDistrictId || "",
    domicileDistrictName: profile?.domicileDistrictName || "",
    domicileVillageId: profile?.domicileVillageId || "",
    domicileVillageName: profile?.domicileVillageName || "",
    domicileAddress: profile?.domicileAddress || "",
    lastEducation: profile?.lastEducation || "",
  }
}
