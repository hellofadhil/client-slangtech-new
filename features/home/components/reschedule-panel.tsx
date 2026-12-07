"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import { RefreshCcw, RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  requestEnrollmentReschedule,
  type ClassEnrollment,
} from "@/features/enrollments/services/enrollments"
import {
  formatScheduleDate,
  getNextSession,
  rescheduleStatusMeta,
  toIsoDateTime,
} from "./dashboard-meta"
import { StatusBadge } from "./dashboard-nav"

export function RescheduleRequestSummaryBanner({
  enrollment,
}: {
  enrollment: ClassEnrollment
}) {
  const currentRequest = enrollment.schedule?.rescheduleRequest

  if (!currentRequest) {
    return null
  }

  return (
    <section className="rounded-lg border border-border bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RotateCcw className="size-4 text-primary" aria-hidden="true" />
          <p className="text-sm font-bold text-foreground">Status Request Reschedule Terakhir</p>
        </div>
        <StatusBadge
          label={rescheduleStatusMeta[currentRequest.status].label}
          className={rescheduleStatusMeta[currentRequest.status].className}
        />
      </div>
      <p className="mt-2.5 text-sm leading-6 text-muted-foreground">{currentRequest.reason}</p>
      {currentRequest.preferredSlots.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-muted-foreground sm:text-sm">
          {currentRequest.preferredSlots.map((slot) => (
            <p key={slot.startsAt}>
              {slot.note ? `${slot.note}: ` : ""}
              {formatScheduleDate(slot.startsAt, slot.timezone)}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

export function RescheduleDialogButton({
  enrollment,
  session,
  onSubmitted,
}: {
  enrollment: ClassEnrollment
  session: UserSession | null
  onSubmitted: () => Promise<void>
}) {
  const sessions = useMemo(
    () => enrollment.schedule?.sessions ?? [],
    [enrollment.schedule?.sessions],
  )
  const nextSession = useMemo(() => getNextSession(sessions), [sessions])
  const firstSessionId = sessions[0]?.id
  const currentRequest = enrollment.schedule?.rescheduleRequest
  const [open, setOpen] = useState(false)
  const [targetSessionId, setTargetSessionId] = useState(nextSession?.id ?? sessions[0]?.id ?? "")
  const [preferredDateTime, setPreferredDateTime] = useState("")
  const [backupDateTime, setBackupDateTime] = useState("")
  const [reason, setReason] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setTargetSessionId(nextSession?.id ?? sessions[0]?.id ?? "")
    setPreferredDateTime("")
    setBackupDateTime("")
    setReason("")
    setErrorMessage("")
  }, [enrollment.id, nextSession?.id, firstSessionId, sessions])

  const hasPendingRequest = currentRequest?.status === "pending_admin_approval"
  const isAllFinished =
    enrollment.status === "completed" ||
    enrollment.schedule?.status === "completed" ||
    (sessions.length > 0 && sessions.every((item) => item.status === "completed"))
  const canRequest =
    sessions.length > 0 &&
    !hasPendingRequest &&
    enrollment.status !== "cancelled" &&
    !isAllFinished

  if (sessions.length === 0 || enrollment.status === "cancelled" || isAllFinished) {
    return null
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!session) {
      setErrorMessage("Sesi login tidak ditemukan.")
      return
    }

    const primarySlot = toIsoDateTime(preferredDateTime)
    const backupSlot = toIsoDateTime(backupDateTime)
    const preferredSlots = [
      primarySlot ? { startsAt: primarySlot, note: "Opsi utama" } : null,
      backupSlot ? { startsAt: backupSlot, note: "Opsi cadangan" } : null,
    ].filter((slot): slot is { startsAt: string; note: string } => slot !== null)

    setErrorMessage("")
    setIsSubmitting(true)

    try {
      await requestEnrollmentReschedule(session, {
        enrollmentId: enrollment.id,
        targetSessionId,
        reason,
        preferredSlots,
      })
      toast.success("Request reschedule sudah dikirim dan menunggu approve admin.")
      setPreferredDateTime("")
      setBackupDateTime("")
      setReason("")
      setOpen(false)
      await onSubmitted()
    } catch (error) {
      const errMsg =
        error instanceof Error ? error.message : "Request reschedule belum berhasil dikirim."
      setErrorMessage(errMsg)
      toast.error(errMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          setErrorMessage("")
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-9 gap-2 bg-white font-bold">
          <RotateCcw className="size-3.5 text-primary" aria-hidden="true" />
          {hasPendingRequest ? "Menunggu Approval Reschedule" : "Request Reschedule"}
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Reschedule</DialogTitle>
          <DialogDescription>Approval akan diproses admin</DialogDescription>
        </DialogHeader>

        {currentRequest && (
          <div className="rounded-lg border border-border bg-brand-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-foreground sm:text-sm">Request terakhir</p>
              <StatusBadge
                label={rescheduleStatusMeta[currentRequest.status].label}
                className={rescheduleStatusMeta[currentRequest.status].className}
              />
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground sm:text-sm">
              {currentRequest.reason}
            </p>
            {currentRequest.preferredSlots.length > 0 && (
              <div className="mt-2 grid gap-1 text-xs text-muted-foreground">
                {currentRequest.preferredSlots.map((slot) => (
                  <p key={slot.startsAt}>
                    {slot.note ? `${slot.note}: ` : ""}
                    {formatScheduleDate(slot.startsAt, slot.timezone)}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldGroup>
            {errorMessage && <FieldError>{errorMessage}</FieldError>}

            <Field>
              <FieldLabel htmlFor="targetSession">Sesi yang Diubah</FieldLabel>
              <select
                id="targetSession"
                value={targetSessionId}
                onChange={(event) => setTargetSessionId(event.target.value)}
                disabled={!canRequest || isSubmitting}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition disabled:cursor-not-allowed disabled:opacity-60 focus:border-ring focus:ring-[3px] focus:ring-ring/50"
                required
              >
                {sessions.map((scheduleSession) => (
                  <option key={scheduleSession.id} value={scheduleSession.id}>
                    Sesi {scheduleSession.sessionNumber} -{" "}
                    {formatScheduleDate(scheduleSession.startsAt, scheduleSession.timezone)}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="preferredDateTime">Opsi Jadwal Utama</FieldLabel>
                <Input
                  id="preferredDateTime"
                  type="datetime-local"
                  value={preferredDateTime}
                  onChange={(event) => setPreferredDateTime(event.target.value)}
                  disabled={!canRequest || isSubmitting}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="backupDateTime">Opsi Cadangan</FieldLabel>
                <Input
                  id="backupDateTime"
                  type="datetime-local"
                  value={backupDateTime}
                  onChange={(event) => setBackupDateTime(event.target.value)}
                  disabled={!canRequest || isSubmitting}
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="rescheduleReason">Alasan</FieldLabel>
              <Textarea
                id="rescheduleReason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Contoh: Ada jadwal kampus/kerja di jam tersebut."
                className="min-h-24"
                disabled={!canRequest || isSubmitting}
                required
              />
              <FieldDescription>
                Admin akan mengecek ketersediaan teacher sebelum menyetujui jadwal baru.
              </FieldDescription>
            </Field>
          </FieldGroup>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Tutup
            </Button>
            <Button type="submit" disabled={!canRequest || isSubmitting}>
              {isSubmitting ? <Spinner /> : <RefreshCcw className="size-4" aria-hidden="true" />}
              {hasPendingRequest ? "Menunggu Approval Admin" : "Kirim Request Reschedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
