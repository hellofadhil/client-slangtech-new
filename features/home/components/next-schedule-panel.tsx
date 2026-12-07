import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { type UserProfile, type UserSession } from "@/features/auth/services/firebase-auth"
import {
  type ClassEnrollment,
  type ScheduleSessionStatus,
  updateTeacherSessionStatus,
} from "@/features/enrollments/services/enrollments"
import { cn } from "@/lib/utils"
import {
  enrollmentStatusMeta,
  formatScheduleDate,
  formatScheduleDay,
  formatScheduleTime,
  getGoogleCalendarUrl,
  getNextSession,
  getSessionStatusLabel,
} from "./dashboard-meta"
import { StatusBadge } from "./dashboard-nav"
import { SessionMaterialsSection } from "./session-materials-section"

export function EmptyDashboard({ isTeacher }: { isTeacher?: boolean } = {}) {
  if (isTeacher) {
    return (
      <section className="relative overflow-hidden rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-primary" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-primary shadow-xs">
              <CalendarClock className="size-6" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-brand-mint px-2.5 py-0.5 text-xs font-bold text-primary">
                Portal Pengajar Resmi
              </div>
              <h2 className="text-xl font-black tracking-normal text-foreground sm:text-2xl">
                Belum Ada Jadwal Mengajar yang Ditugaskan
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Jadwal sesi mengajar Anda diatur dan diberikan langsung oleh Admin LKP SlangTech. Begitu admin menetapkan jadwal kelas untuk Anda, detail pertemuan dan link kelas online akan otomatis muncul di sini.
              </p>
              <div className="pt-2">
                <a
                  href="https://api.whatsapp.com/send/?phone=6282122210770&text=Halo%20Admin%20SlangTech,%20saya%20guru%20SlangTech%20ingin%20koordinasi%20mengenai%20jadwal%20mengajar."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#20bd5a] sm:text-sm"
                >
                  <MessageSquare className="size-4" />
                  Hubungi Admin via WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-white via-brand-surface/40 to-brand-mint/20 p-6 shadow-sm transition sm:p-8">
      <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-brand-mint/40 blur-2xl" />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-3">
          <h2 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
            Siap Tingkatkan Bahasamu?
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Kamu belum memiliki kelas atau event aktif. Pilih kelas bahasa Mandarin, Cantonese, English, atau Japanese bersama tutor berpengalaman sekarang.
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs font-bold text-foreground/80 sm:grid-cols-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-white/80 p-2">
              <Check className="size-3.5 text-primary" />
              <span>Jadwal Fleksibel</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-white/80 p-2">
              <Check className="size-3.5 text-primary" />
              <span>Tutor Native / Pro</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-white/80 p-2">
              <Check className="size-3.5 text-primary" />
              <span>Sertifikat Resmi</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
          <Button asChild className="h-11 px-6 font-bold shadow-md shadow-primary/20">
            <Link href="/classes">
              Lihat Pilihan Kelas
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 bg-white px-6 font-bold hover:bg-brand-mint">
            <Link href="/events">
              Jelajahi Event
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

export function EnrollmentSelector({
  enrollments,
  selectedEnrollmentId,
  onSelect,
}: {
  enrollments: ClassEnrollment[]
  selectedEnrollmentId: string
  onSelect: (enrollmentId: string) => void
}) {
  if (enrollments.length <= 1) {
    return null
  }

  return (
    <section className="rounded-xl border border-border bg-white p-4 shadow-sm">
      <Field>
        <FieldLabel htmlFor="activeEnrollment" className="text-xs font-black uppercase tracking-wider text-primary">
          Pilih Program Kelas Aktif ({enrollments.length} Kelas)
        </FieldLabel>
        <select
          id="activeEnrollment"
          value={selectedEnrollmentId}
          onChange={(event) => onSelect(event.target.value)}
          className="h-10 rounded-md border border-input bg-brand-surface px-3 text-sm font-bold text-foreground outline-none transition focus:border-ring focus:ring-[3px] focus:ring-ring/50"
        >
          {enrollments.map((enrollment) => (
            <option key={enrollment.id} value={enrollment.id}>
              {enrollment.classSnapshot.displayName} ({enrollmentStatusMeta[enrollment.status].label})
            </option>
          ))}
        </select>
      </Field>
    </section>
  )
}

export function SessionCountdown({ startsAt, endsAt }: { startsAt: string; endsAt: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    text: string
    isLive: boolean
    isPast: boolean
  }>({ text: "", isLive: false, isPast: false })

  useEffect(() => {
    const calculateTime = () => {
      const now = Date.now()
      const start = new Date(startsAt).getTime()
      const end = endsAt ? new Date(endsAt).getTime() : start + 60 * 60 * 1000

      if (now >= start && now <= end) {
        setTimeLeft({ text: "Sesi Sedang Berlangsung!", isLive: true, isPast: false })
        return
      }

      if (now > end) {
        setTimeLeft({ text: "Sesi Selesai", isLive: false, isPast: true })
        return
      }

      const diff = start - now
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

      if (days > 0) {
        setTimeLeft({
          text: `Mulai dalam ${days} hari ${hours} jam lagi`,
          isLive: false,
          isPast: false,
        })
      } else if (hours > 0) {
        setTimeLeft({
          text: `Mulai dalam ${hours} jam ${minutes} menit lagi`,
          isLive: false,
          isPast: false,
        })
      } else {
        setTimeLeft({
          text: `Mulai dalam ${Math.max(1, minutes)} menit lagi`,
          isLive: minutes <= 15,
          isPast: false,
        })
      }
    }

    calculateTime()
    const timer = setInterval(calculateTime, 30_000)
    return () => clearInterval(timer)
  }, [startsAt, endsAt])

  if (!timeLeft.text || timeLeft.isPast) {
    return null
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold transition-all",
        timeLeft.isLive
          ? "animate-pulse border border-emerald-300 bg-emerald-50 text-emerald-700"
          : "border border-primary/20 bg-brand-mint/60 text-primary",
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          timeLeft.isLive ? "animate-ping bg-emerald-600" : "bg-primary",
        )}
      />
      <Clock className="size-3.5" />
      <span>{timeLeft.text}</span>
    </div>
  )
}

export function NextSchedulePanel({
  enrollment,
  isTeacher,
  profile,
}: {
  enrollment: ClassEnrollment
  isTeacher?: boolean
  profile?: UserProfile | null
}) {
  const sessions = enrollment.schedule?.sessions ?? []
  const teacherSessions =
    isTeacher && profile
      ? sessions.filter(
          (s) =>
            (profile.uid && s.teacherId === profile.uid) ||
            (profile.fullName && s.teacherName?.toLowerCase() === profile.fullName.toLowerCase()) ||
            (profile.nickname && s.teacherName?.toLowerCase() === profile.nickname.toLowerCase()),
        )
      : sessions
  const effectiveSessions = isTeacher && teacherSessions.length > 0 ? teacherSessions : sessions
  const nextSession = getNextSession(effectiveSessions)
  const isAllFinished =
    enrollment.status === "completed" ||
    enrollment.schedule?.status === "completed" ||
    (sessions.length > 0 && sessions.every((s) => s.status === "completed"))
  const enrollmentMeta = isAllFinished
    ? enrollmentStatusMeta.completed
    : enrollmentStatusMeta[enrollment.status]

  const calendarUrl = nextSession
    ? getGoogleCalendarUrl({
        title: `${enrollment.classSnapshot.displayName} - ${nextSession.title || `Sesi ${nextSession.sessionNumber}`}`,
        description: `Kelas bahasa LKP SlangTech bersama ${nextSession.teacherName || "Tutor"}`,
        startsAt: nextSession.startsAt,
        endsAt: nextSession.endsAt,
        meetingUrl: nextSession.meetingUrl,
      })
    : null

  return (
    <section className="relative overflow-hidden rounded-xl border border-border bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary via-brand-lime to-primary" />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary">
              <CalendarCheck2 className="size-4" />
              Kelas Berikutnya
            </p>
            {nextSession && (
              <SessionCountdown startsAt={nextSession.startsAt} endsAt={nextSession.endsAt} />
            )}
          </div>
          <h2 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
            {nextSession?.title ||
              (nextSession ? `Sesi ${nextSession.sessionNumber}` : enrollment.classSnapshot.displayName)}
          </h2>
          <p className="text-sm font-medium leading-6 text-muted-foreground">
            {enrollment.classSnapshot.displayName}
          </p>
          {nextSession && (nextSession.materials?.length ?? 0) > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-brand-mint/50 px-2.5 py-0.5 text-xs font-bold text-primary">
              <BookOpen className="size-3.5" aria-hidden="true" />
              <span>{nextSession.materials?.length} materi sesi tersedia</span>
            </div>
          )}
        </div>
        <StatusBadge label={enrollmentMeta.label} className={enrollmentMeta.className} />
      </div>

      {nextSession ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border/60 bg-brand-surface/60 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Hari & Tanggal</p>
              <p className="mt-1 text-base font-black text-foreground">
                {formatScheduleDay(nextSession.startsAt, nextSession.timezone)}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-brand-surface/60 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Jam Belajar</p>
              <p className="mt-1 text-base font-black text-foreground">
                {formatScheduleTime(nextSession.startsAt, nextSession.timezone)}
                {" - "}
                {formatScheduleTime(nextSession.endsAt, nextSession.timezone)}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-brand-surface/60 p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {isTeacher ? "Peserta / Siswa" : "Tutor"}
              </p>
              <p className="mt-1 truncate text-base font-black text-foreground">
                {isTeacher
                  ? enrollment.studentSnapshot?.fullName || "Siswa SlangTech"
                  : nextSession.teacherName || "Teacher LKP SlangTech"}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span className="flex items-center gap-1.5">
                {nextSession.locationType === "online" ? (
                  <Video className="size-3.5 text-primary" />
                ) : (
                  <MapPin className="size-3.5 text-primary" />
                )}
                {nextSession.locationLabel ||
                  (nextSession.locationType === "online" ? "Online Class" : "Offline Class")}
              </span>
              {calendarUrl && (
                <Link
                  href={calendarUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 font-bold text-primary hover:underline"
                >
                  <CalendarPlus className="size-3.5" />
                  + Google Cal
                </Link>
              )}
            </div>

            {nextSession.meetingUrl ? (
              <Button
                asChild
                className="h-12 w-full bg-brand-green-deep text-sm font-black uppercase tracking-wider shadow-sm hover:bg-brand-green-deep/90"
              >
                <Link href={nextSession.meetingUrl} target="_blank" rel="noreferrer">
                  Masuk Kelas Sekarang
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            ) : (
              <Button type="button" disabled className="h-12 w-full text-sm font-black uppercase">
                Link Belum Tersedia
              </Button>
            )}
          </div>
        </div>
      ) : isAllFinished ? (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold">Semua Sesi Selesai (Finish)</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-700 sm:text-sm">
              Seluruh {sessions.length} sesi pada kelas {enrollment.classSnapshot.displayName} telah diselesaikan.
            </p>
          </div>
        </div>
      ) : isTeacher ? (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-primary/20 bg-brand-mint/40 p-4 text-primary">
          <CalendarClock className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="text-sm font-bold">Jadwal Sesi Sedang Disusun oleh Admin</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Admin LKP SlangTech sedang memproses penetapan tanggal dan link kelas untuk program ini.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="text-sm font-bold">
              {enrollment.payment.status === "paid"
                ? "Pembayaran lunas, jadwal sedang disusun admin."
                : "Jadwal akan muncul setelah pembayaran dikonfirmasi admin."}
            </p>
            <p className="mt-1 text-sm leading-6">
              Status ini otomatis berubah saat admin mengisi sesi belajar di data enrollment.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

export function ScheduleList({
  enrollment,
  isTeacher,
  profile,
  userSession,
  onSubmitted,
  headerAction,
}: {
  enrollment: ClassEnrollment
  isTeacher?: boolean
  profile?: UserProfile | null
  userSession?: UserSession | null
  onSubmitted?: () => Promise<void>
  headerAction?: ReactNode
}) {
  const [updatingSessionId, setUpdatingSessionId] = useState<string | null>(null)
  const allSessions = enrollment.schedule?.sessions ?? []
  const teacherSessions =
    isTeacher && profile
      ? allSessions.filter(
          (s) =>
            (profile.uid && s.teacherId === profile.uid) ||
            (profile.fullName && s.teacherName?.toLowerCase() === profile.fullName.toLowerCase()) ||
            (profile.nickname && s.teacherName?.toLowerCase() === profile.nickname.toLowerCase()),
        )
      : allSessions
  const sessions = isTeacher && teacherSessions.length > 0 ? teacherSessions : allSessions
  const completedCount = sessions.filter((s) => s.status === "completed").length
  const totalSessions = enrollment.classSnapshot.totalSessions || sessions.length
  const isAllFinished =
    enrollment.status === "completed" ||
    enrollment.schedule?.status === "completed" ||
    (allSessions.length > 0 && allSessions.every((s) => s.status === "completed"))

  const canTeacherUpdateSession = (sessionItem: (typeof sessions)[number]) => {
    if (!isTeacher || !userSession?.idToken || enrollment.status === "cancelled") {
      return false
    }
    if (!sessionItem.teacherId && !sessionItem.teacherName) {
      return true
    }
    if (!profile) {
      return false
    }
    return Boolean(
      (profile.uid && sessionItem.teacherId === profile.uid) ||
        (profile.fullName &&
          sessionItem.teacherName?.toLowerCase() === profile.fullName.toLowerCase()) ||
        (profile.nickname &&
          sessionItem.teacherName?.toLowerCase() === profile.nickname.toLowerCase()),
    )
  }

  const handleStatusChange = async (
    sessionId: string,
    nextStatus: ScheduleSessionStatus,
  ) => {
    if (!userSession?.idToken || nextStatus === "rescheduled") {
      return
    }

    setUpdatingSessionId(sessionId)
    try {
      const result = await updateTeacherSessionStatus({
        session: userSession,
        enrollmentId: enrollment.id,
        sessionId,
        status: nextStatus,
      })

      if (result.allCompleted) {
        toast.success("Semua sesi telah selesai! Status kelas kini Finish.")
      } else {
        toast.success("Status sesi berhasil diperbarui.")
      }

      if (onSubmitted) {
        await onSubmitted()
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal memperbarui status sesi.",
      )
    } finally {
      setUpdatingSessionId(null)
    }
  }

  return (
    <section className="rounded-lg border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-black tracking-normal text-foreground">
              {isTeacher ? "Daftar Jadwal Mengajar" : "Daftar Jadwal"}
            </h2>
            {isAllFinished && (
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700"
              >
                Finish
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {completedCount} selesai dari {totalSessions} sesi terjadwal
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {headerAction}
          {!headerAction && <CalendarClock className="size-5 text-primary" aria-hidden="true" />}
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        {sessions.length > 0 ? (
          sessions.map((session) => {
            const canEditStatus = canTeacherUpdateSession(session)
            const isUpdating = updatingSessionId === session.id

            return (
              <div
                key={session.id}
                className="rounded-lg border border-border bg-brand-surface p-4"
              >
                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="border-border bg-white text-foreground">
                        Sesi {session.sessionNumber || "-"}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          "border text-xs font-bold",
                          session.status === "completed" &&
                            "border-emerald-200 bg-emerald-50 text-emerald-700",
                          session.status === "cancelled" &&
                            "border-red-200 bg-red-50 text-red-700",
                          session.status !== "completed" &&
                            session.status !== "cancelled" &&
                            "border-primary/20 bg-brand-mint text-primary",
                        )}
                      >
                        {getSessionStatusLabel(session.status)}
                      </Badge>
                    </div>
                    <h3 className="mt-3 text-sm font-black text-foreground">
                      {session.title || `Sesi ${session.sessionNumber}`}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {formatScheduleDate(session.startsAt, session.timezone)}
                    </p>
                  </div>
                  <div className="text-sm text-muted-foreground sm:text-right">
                    <p className="font-bold text-foreground">
                      {formatScheduleTime(session.startsAt, session.timezone)}
                      {" - "}
                      {formatScheduleTime(session.endsAt, session.timezone)}
                    </p>
                    <p className="mt-1">
                      {isTeacher
                        ? enrollment.studentSnapshot?.fullName
                          ? `Siswa: ${enrollment.studentSnapshot.fullName}`
                          : "Peserta SlangTech"
                        : session.teacherName || "Teacher LKP SlangTech"}
                    </p>
                    {session.meetingUrl && (
                      <a
                        href={session.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                      >
                        <Video className="size-3" aria-hidden="true" />
                        Buka Link Kelas
                      </a>
                    )}
                  </div>
                </div>

                {canEditStatus && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`session-status-${session.id}`}
                        className="text-xs font-bold text-muted-foreground"
                      >
                        Status Sesi
                      </label>
                      <select
                        id={`session-status-${session.id}`}
                        value={session.status}
                        disabled={isUpdating || updatingSessionId !== null}
                        onChange={(event) =>
                          handleStatusChange(
                            session.id,
                            event.target.value as ScheduleSessionStatus,
                          )
                        }
                        className="h-9 rounded-md border border-input bg-white px-2.5 text-xs font-bold text-foreground outline-none transition focus:border-ring focus:ring-[3px] focus:ring-ring/50 disabled:opacity-60"
                      >
                        <option value="scheduled">Terjadwal</option>
                        <option value="completed">Selesai</option>
                        <option value="cancelled">Dibatalkan</option>
                        {session.status === "rescheduled" && (
                          <option value="rescheduled" disabled>
                            Dijadwal Ulang
                          </option>
                        )}
                      </select>
                      {isUpdating && (
                        <Loader2
                          className="size-4 animate-spin text-primary"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    {session.status !== "completed" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isUpdating || updatingSessionId !== null}
                        onClick={() => handleStatusChange(session.id, "completed")}
                        className="h-9 gap-1.5 border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Tandai Selesai
                      </Button>
                    )}
                  </div>
                )}

                <SessionMaterialsSection
                  enrollmentId={enrollment.id}
                  sessionItem={session}
                  isTeacher={isTeacher}
                  userSession={userSession}
                  onMaterialsUpdated={onSubmitted}
                />
              </div>
            )
          })
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-brand-surface p-5 text-sm leading-7 text-muted-foreground">
            {isTeacher
              ? "Jadwal sesi mengajar belum tersedia. Admin akan menetapkan jadwal untuk kelas ini."
              : "Jadwal belum tersedia."}
          </div>
        )}
      </div>
    </section>
  )
}
