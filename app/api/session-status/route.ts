import { NextResponse } from "next/server"

import {
  isTeacherAssignedToSession,
  MaterialApiError,
  patchEnrollmentSessionStatus,
  verifyTeacherAccessForEnrollment,
} from "@/lib/session-materials/server"

export const runtime = "nodejs"

const ALLOWED_SESSION_STATUSES = new Set(["scheduled", "completed", "cancelled"])

type UpdateSessionStatusPayload = {
  idToken?: string
  enrollmentId?: string
  sessionId?: string
  status?: string
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as UpdateSessionStatusPayload | null

    if (!body) {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 })
    }

    const idToken = String(body.idToken ?? "")
    const enrollmentId = String(body.enrollmentId ?? "").trim()
    const sessionId = String(body.sessionId ?? "").trim()
    const status = String(body.status ?? "").trim()

    if (!sessionId) {
      return NextResponse.json({ error: "Sesi kelas wajib dipilih." }, { status: 400 })
    }

    if (!ALLOWED_SESSION_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Status sesi tidak valid. Gunakan Terjadwal, Selesai, atau Dibatalkan." },
        { status: 400 },
      )
    }

    const { teacherUid, teacherNamesLower, enrollmentStatus, schedule, sessions } =
      await verifyTeacherAccessForEnrollment(idToken, enrollmentId)

    if (!schedule || sessions.length === 0) {
      return NextResponse.json({ error: "Jadwal sesi belum tersedia." }, { status: 400 })
    }

    if (enrollmentStatus === "cancelled") {
      return NextResponse.json(
        { error: "Sesi pada kelas yang sudah dibatalkan tidak dapat diubah." },
        { status: 400 },
      )
    }

    const targetIndex = sessions.findIndex((session) => session.id === sessionId)
    if (targetIndex === -1) {
      return NextResponse.json({ error: "Sesi kelas tidak ditemukan." }, { status: 404 })
    }

    const targetSession = sessions[targetIndex]
    if (!isTeacherAssignedToSession(targetSession, teacherUid, teacherNamesLower)) {
      return NextResponse.json(
        { error: "Anda hanya dapat mengubah status sesi yang ditugaskan kepada Anda." },
        { status: 403 },
      )
    }

    const updatedSessions = sessions.map((session, index) =>
      index === targetIndex ? { ...session, status } : session,
    )

    const allCompleted =
      updatedSessions.length > 0 &&
      updatedSessions.every((session) => session.status === "completed")
    const allCancelled =
      updatedSessions.length > 0 &&
      updatedSessions.every((session) => session.status === "cancelled")

    const rescheduleRequest =
      schedule.rescheduleRequest && typeof schedule.rescheduleRequest === "object"
        ? (schedule.rescheduleRequest as Record<string, unknown>)
        : null
    const hasPendingReschedule = rescheduleRequest?.status === "pending_admin_approval"

    const scheduleStatus = allCompleted
      ? "completed"
      : allCancelled
        ? "cancelled"
        : hasPendingReschedule
          ? "reschedule_requested"
          : "assigned"

    const nextEnrollmentStatus = allCompleted
      ? "completed"
      : enrollmentStatus === "completed"
        ? "confirmed"
        : enrollmentStatus

    const updatedAt = new Date().toISOString()

    await patchEnrollmentSessionStatus({
      enrollmentId,
      enrollmentStatus: nextEnrollmentStatus,
      scheduleStatus,
      sessions: updatedSessions,
      updatedAt,
    })

    return NextResponse.json({
      ok: true,
      sessionId,
      status,
      scheduleStatus,
      enrollmentStatus: nextEnrollmentStatus,
      allCompleted,
    })
  } catch (error) {
    if (error instanceof MaterialApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memperbarui status sesi." },
      { status: 500 },
    )
  }
}
