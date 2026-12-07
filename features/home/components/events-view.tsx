import Link from "next/link"
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react"
import {
  ArrowRight,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronLeft,
  FileUp,
  Ticket,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { type UserSession } from "@/features/auth/services/firebase-auth"
import {
  submitEventSessionAttendance,
  type EventEnrollment,
} from "@/features/enrollments/services/enrollments"
import {
  eventEnrollmentStatusMeta,
  formatPrice,
  formatScheduleDate,
  formatScheduleDay,
  formatScheduleTime,
  getAttendanceWindow,
  getEventTrainerNames,
  MAX_UPLOAD_FILE_SIZE,
  paymentStatusMeta,
} from "./dashboard-meta"
import { StatusBadge } from "./dashboard-nav"

export function EventSessionAttendanceForm({
  enrollment,
  eventSession,
  session,
  onSubmitted,
  onClose,
}: {
  enrollment: EventEnrollment
  eventSession: EventEnrollment["eventSnapshot"]["sessions"][number]
  session: UserSession | null
  onSubmitted: () => void | Promise<void>
  onClose: () => void
}) {
  const sessionKey = `${eventSession.id || `session-${eventSession.sessionNumber || "unknown"}`}`.replace(
    /[^a-zA-Z0-9_-]/g,
    "_",
  )
  const existingAttendance = enrollment.eventAttendances[sessionKey]
  const [materialSummary, setMaterialSummary] = useState(existingAttendance?.materialSummary ?? "")
  const [documentationFile, setDocumentationFile] = useState<File | null>(null)
  const [errorMessage, setErrorMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const attendanceWindow = getAttendanceWindow(eventSession.startsAt)
  const canSubmitAttendance =
    attendanceWindow.isOpen && materialSummary.trim().length > 0 && Boolean(documentationFile)

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null

    if (nextFile && nextFile.size > MAX_UPLOAD_FILE_SIZE) {
      setDocumentationFile(null)
      setErrorMessage("Ukuran foto dokumentasi harus di bawah 1,5 MB.")
      event.target.value = ""
      return
    }

    setErrorMessage("")
    setDocumentationFile(nextFile)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!session) {
      setErrorMessage("Sesi login tidak ditemukan.")
      return
    }

    if (!attendanceWindow.isOpen) {
      setErrorMessage(attendanceWindow.reason)
      return
    }

    if (!documentationFile) {
      setErrorMessage("Upload foto dokumentasi dulu untuk mengirim absensi.")
      return
    }

    setErrorMessage("")
    setIsSubmitting(true)

    try {
      await submitEventSessionAttendance(session, {
        enrollment,
        sessionItem: eventSession,
        materialSummary,
        documentationFile,
      })
      toast.success("Absensi sesi berhasil dikirim")
      await onSubmitted()
      onClose()
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Absensi belum berhasil dikirim."
      setErrorMessage(errMsg)
      toast.error(errMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        {errorMessage && <FieldError>{errorMessage}</FieldError>}

        {existingAttendance && (
          <div className="rounded-md border border-primary/20 bg-brand-mint/40 px-3 py-2 text-sm font-medium text-primary">
            Absensi sesi ini sudah pernah dikirim. Mengirim ulang akan memperbarui data absensi.
          </div>
        )}

        {!attendanceWindow.isOpen && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {attendanceWindow.reason}
          </div>
        )}

        <Field>
          <FieldLabel htmlFor={`material-${sessionKey}`}>Materi yang Didapat</FieldLabel>
          <Textarea
            id={`material-${sessionKey}`}
            value={materialSummary}
            onChange={(event) => setMaterialSummary(event.target.value)}
            placeholder="Jelaskan materi atau insight yang kamu dapat dari sesi ini."
            className="min-h-28 bg-white"
            disabled={!attendanceWindow.isOpen || isSubmitting}
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`documentation-${sessionKey}`}>Foto Dokumentasi</FieldLabel>
          <Input
            id={`documentation-${sessionKey}`}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={!attendanceWindow.isOpen || isSubmitting}
            required
          />
          <FieldDescription>
            Upload foto dokumentasi maksimal 1,5 MB yang memperlihatkan dirimu hadir atau kamera sedang aktif.
            Foto akan dikompres sebelum disimpan.
          </FieldDescription>
          {documentationFile && (
            <div className="flex items-center gap-2 rounded-md border border-border bg-brand-surface px-3 py-2 text-sm text-muted-foreground">
              <FileUp className="size-4 text-primary" />
              <span className="truncate">{documentationFile.name}</span>
            </div>
          )}
        </Field>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" disabled={isSubmitting || !canSubmitAttendance}>
            {isSubmitting ? <Spinner /> : <Camera className="size-4" />}
            {isSubmitting ? "Mengirim Absensi..." : "Kirim Absensi"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

export function EventSessionList({
  enrollment,
  session,
  onSubmitted,
}: {
  enrollment: EventEnrollment
  session: UserSession | null
  onSubmitted: () => void | Promise<void>
}) {
  const sessions = enrollment.eventSnapshot.sessions
  const [activeAttendanceSessionKey, setActiveAttendanceSessionKey] = useState("")
  const activeAttendanceSession =
    sessions.find((eventSession) => {
      const sessionKey = `${eventSession.id || `session-${eventSession.sessionNumber || "unknown"}`}`.replace(
        /[^a-zA-Z0-9_-]/g,
        "_",
      )
      return sessionKey === activeAttendanceSessionKey
    }) ?? null
  const activeAttendanceWindow = activeAttendanceSession
    ? getAttendanceWindow(activeAttendanceSession.startsAt)
    : null

  return (
    <section className="rounded-lg border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black tracking-normal text-foreground">Daftar Sesi</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {sessions.length || 1} sesi event
          </p>
        </div>
        <CalendarClock className="size-5 text-primary" />
      </div>

      <div className="mt-5 grid gap-3">
        {sessions.length > 0 ? (
          sessions.map((eventSession) => {
            const sessionKey = `${eventSession.id || `session-${eventSession.sessionNumber || "unknown"}`}`.replace(
              /[^a-zA-Z0-9_-]/g,
              "_",
            )
            const existingAttendance = enrollment.eventAttendances[sessionKey]
            const attendanceWindow = getAttendanceWindow(eventSession.startsAt)

            return (
              <div
                key={eventSession.id || eventSession.sessionNumber}
                className="grid gap-4 rounded-lg border border-border bg-brand-surface p-4 sm:grid-cols-[1fr_auto] sm:items-center"
              >
                <div>
                  <Badge variant="outline" className="border-primary/20 bg-brand-mint text-primary">
                    Sesi {eventSession.sessionNumber || "-"}
                  </Badge>
                  {existingAttendance && (
                    <Badge variant="outline" className="ml-2 border-primary/20 bg-white text-primary">
                      Sudah Absensi
                    </Badge>
                  )}
                  <h3 className="mt-3 text-sm font-black text-foreground">
                    {eventSession.title || `Sesi ${eventSession.sessionNumber}`}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {formatScheduleDate(eventSession.startsAt, eventSession.timezone)}
                  </p>
                  {eventSession.notes && (
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{eventSession.notes}</p>
                  )}
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {attendanceWindow.isOpen && attendanceWindow.closesAt
                      ? `Absensi dibuka sampai ${formatScheduleDate(
                          attendanceWindow.closesAt.toISOString(),
                          eventSession.timezone,
                        )}.`
                      : attendanceWindow.reason}
                  </p>
                </div>
                <Button
                  type="button"
                  variant={existingAttendance ? "outline" : "default"}
                  className="w-full sm:w-fit"
                  disabled={!attendanceWindow.isOpen}
                  onClick={() => setActiveAttendanceSessionKey(sessionKey)}
                >
                  {existingAttendance ? <CheckCircle2 className="size-4" /> : <Camera className="size-4" />}
                  {attendanceWindow.isOpen
                    ? existingAttendance
                      ? "Edit Absensi"
                      : "Absensi untuk sesi ini"
                    : "Absensi Ditutup"}
                </Button>
              </div>
            )
          })
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-brand-surface p-5 text-sm leading-7 text-muted-foreground">
            Jadwal sesi akan segera diumumkan.
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(activeAttendanceSession)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveAttendanceSessionKey("")
          }
        }}
      >
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
          {activeAttendanceSession && activeAttendanceWindow && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-black tracking-normal text-foreground">
                  Absensi Sesi {activeAttendanceSession.sessionNumber || "-"}
                </DialogTitle>
                <DialogDescription className="leading-6">
                  {activeAttendanceSession.title || `Sesi ${activeAttendanceSession.sessionNumber}`} -{" "}
                  {formatScheduleDate(activeAttendanceSession.startsAt, activeAttendanceSession.timezone)}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border border-border bg-brand-surface p-4">
                <p className="text-sm font-bold text-foreground">Yang perlu dikirim</p>
                <div className="mt-2 grid gap-2 text-sm leading-6 text-muted-foreground">
                  <p className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                    Ringkasan materi atau insight yang kamu dapat.
                  </p>
                  <p className="flex gap-2">
                    <Camera className="mt-0.5 size-4 shrink-0 text-primary" />
                    Foto dokumentasi yang memperlihatkan dirimu hadir atau kamera aktif.
                  </p>
                  <p className="flex gap-2">
                    <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
                    {activeAttendanceWindow.isOpen && activeAttendanceWindow.closesAt
                      ? `Batas absensi: ${formatScheduleDate(
                          activeAttendanceWindow.closesAt.toISOString(),
                          activeAttendanceSession.timezone,
                        )}.`
                      : activeAttendanceWindow.reason}
                  </p>
                </div>
              </div>

              <EventSessionAttendanceForm
                enrollment={enrollment}
                eventSession={activeAttendanceSession}
                session={session}
                onSubmitted={onSubmitted}
                onClose={() => setActiveAttendanceSessionKey("")}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

export function EventDetailPanel({ enrollment }: { enrollment: EventEnrollment }) {
  const statusMeta = eventEnrollmentStatusMeta[enrollment.status]
  const paymentMeta = paymentStatusMeta[enrollment.payment.status]

  return (
    <section className="rounded-lg border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-black text-primary">
            <Ticket className="size-5" />
            Event Terdaftar
          </p>
          <h2 className="mt-3 text-2xl font-black tracking-normal text-foreground sm:text-3xl">
            {enrollment.eventSnapshot.displayName}
          </h2>
          <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">
            {getEventTrainerNames(enrollment)}
          </p>
        </div>
        <StatusBadge label={statusMeta.label} className={statusMeta.className} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-l-2 border-brand-lime pl-4">
          <p className="text-sm font-bold text-muted-foreground">Tanggal</p>
          <p className="mt-1 text-sm font-black text-foreground">
            {formatScheduleDay(enrollment.eventSnapshot.startsAt, enrollment.eventSnapshot.timezone)}
          </p>
        </div>
        <div className="border-l-2 border-border pl-4">
          <p className="text-sm font-bold text-muted-foreground">Jam</p>
          <p className="mt-1 text-sm font-black text-foreground">
            {formatScheduleTime(enrollment.eventSnapshot.startsAt, enrollment.eventSnapshot.timezone)}
          </p>
        </div>
        <div className="border-l-2 border-border pl-4">
          <p className="text-sm font-bold text-muted-foreground">Payment</p>
          <p className="mt-1 text-sm font-black text-foreground">
            {formatPrice(enrollment.payment.amount || enrollment.eventSnapshot.selectedPrice)}
          </p>
        </div>
        <div className="border-l-2 border-border pl-4">
          <p className="text-sm font-bold text-muted-foreground">Status Payment</p>
          <div className="mt-1">
            <StatusBadge label={paymentMeta.label} className={paymentMeta.className} />
          </div>
        </div>
      </div>
    </section>
  )
}

export function EventsView({
  enrollments,
  detailEnrollment,
  session,
  onOpenDetail,
  onBackToList,
  onSubmitted,
  refreshButton,
}: {
  enrollments: EventEnrollment[]
  detailEnrollment: EventEnrollment | null
  session: UserSession | null
  onOpenDetail: (enrollmentId: string) => void
  onBackToList: () => void
  onSubmitted: () => void | Promise<void>
  refreshButton: ReactNode
}) {
  if (enrollments.length === 0) {
    return (
      <section className="rounded-lg border border-dashed border-border bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-brand-mint text-primary">
              <CalendarClock className="size-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-normal text-foreground">Belum ada event</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                Event yang sudah kamu daftar akan muncul di sini.
              </p>
            </div>
          </div>
          {refreshButton}
        </div>
        <Button asChild className="mt-5 w-full sm:w-fit">
          <Link href="/events">
            Lihat Event
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </section>
    )
  }

  if (detailEnrollment) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={onBackToList} className="w-fit">
            <ChevronLeft className="size-4" />
            Kembali ke Event
          </Button>
          {refreshButton}
        </div>
        <EventDetailPanel enrollment={detailEnrollment} />
        <EventSessionList enrollment={detailEnrollment} session={session} onSubmitted={onSubmitted} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
            Event Saya
          </h1>
          <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">
            Semua event yang sudah kamu daftar.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {refreshButton}
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <Link href="/events">
              Lihat Event Lain
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {enrollments.map((enrollment) => {
          const statusMeta = eventEnrollmentStatusMeta[enrollment.status]
          const paymentMeta = paymentStatusMeta[enrollment.payment.status]
          const sessionCount = enrollment.eventSnapshot.sessions.length || 1

          return (
            <section
              key={enrollment.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-white p-5 shadow-sm transition hover:border-primary/25 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-black text-primary">
                      <Ticket className="size-4" />
                      Event
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(enrollment.id)}
                      className="mt-2 block text-left text-xl font-black tracking-normal text-foreground transition hover:text-primary focus-visible:rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {enrollment.eventSnapshot.displayName}
                    </button>
                  </div>
                  <StatusBadge label={statusMeta.label} className={statusMeta.className} />
                </div>

                <div className="mt-5 grid gap-3 border-t border-border pt-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-muted-foreground">Jadwal</span>
                    <span className="text-right font-black text-foreground">
                      {formatScheduleDay(enrollment.eventSnapshot.startsAt, enrollment.eventSnapshot.timezone)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-muted-foreground">Jam</span>
                    <span className="font-black text-foreground">
                      {formatScheduleTime(enrollment.eventSnapshot.startsAt, enrollment.eventSnapshot.timezone)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-muted-foreground">Trainer</span>
                    <span className="text-right font-black text-foreground">{getEventTrainerNames(enrollment)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-muted-foreground">Sesi</span>
                    <span className="font-black text-foreground">{sessionCount} sesi</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-surface px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-muted-foreground">Payment</p>
                    <p className="mt-1 text-lg font-black text-foreground">
                      {formatPrice(enrollment.payment.amount || enrollment.eventSnapshot.selectedPrice)}
                    </p>
                  </div>
                  <StatusBadge label={paymentMeta.label} className={paymentMeta.className} />
                </div>

                <Button type="button" onClick={() => onOpenDetail(enrollment.id)} className="mt-5 h-11 w-full">
                  Detail Event
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
