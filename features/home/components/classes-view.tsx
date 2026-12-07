import { type ReactNode } from "react"
import { ArrowRight, ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { type UserProfile, type UserSession } from "@/features/auth/services/firebase-auth"
import { type ClassEnrollment } from "@/features/enrollments/services/enrollments"
import {
  enrollmentStatusMeta,
  formatScheduleDay,
  formatScheduleTime,
  getNextSession,
} from "./dashboard-meta"
import { StatusBadge } from "./dashboard-nav"
import { EmptyDashboard, NextSchedulePanel, ScheduleList } from "./next-schedule-panel"
import {
  RescheduleDialogButton,
  RescheduleRequestSummaryBanner,
} from "./reschedule-panel"

export function ClassListView({
  enrollments,
  onOpenDetail,
  isTeacher,
  profile,
}: {
  enrollments: ClassEnrollment[]
  onOpenDetail: (enrollmentId: string) => void
  isTeacher?: boolean
  profile?: UserProfile | null
}) {
  if (enrollments.length === 0) {
    return <EmptyDashboard isTeacher={isTeacher} />
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {enrollments.map((enrollment) => {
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
        const completedCount = sessions.filter((s) => s.status === "completed").length
        const isAllFinished =
          enrollment.status === "completed" ||
          enrollment.schedule?.status === "completed" ||
          (sessions.length > 0 && completedCount === sessions.length)
        const enrollmentMeta = isAllFinished
          ? enrollmentStatusMeta.completed
          : enrollmentStatusMeta[enrollment.status]

        return (
          <section
            key={enrollment.id}
            className="flex flex-col justify-between rounded-xl border border-border bg-white p-5 shadow-sm transition hover:border-primary/25 hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-black tracking-normal text-foreground">
                    {enrollment.classSnapshot.displayName}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Level: {enrollment.classSnapshot.level || "All levels"}
                  </p>
                </div>
                <StatusBadge label={enrollmentMeta.label} className={enrollmentMeta.className} />
              </div>

              <div className="mt-5 grid gap-3 border-t border-border pt-5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-bold text-muted-foreground">Progress</span>
                  <span className="font-black text-foreground">
                    {completedCount} / {enrollment.classSnapshot.totalSessions || sessions.length} sesi selesai
                  </span>
                </div>
                {nextSession ? (
                  <>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-bold text-muted-foreground">
                        Sesi {nextSession.sessionNumber || "-"}
                      </span>
                      <span className="font-black text-foreground">
                        {formatScheduleTime(nextSession.startsAt, nextSession.timezone)}
                      </span>
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {formatScheduleDay(nextSession.startsAt, nextSession.timezone)}
                      {isTeacher
                        ? enrollment.studentSnapshot?.fullName
                          ? ` - Siswa: ${enrollment.studentSnapshot.fullName}`
                          : ""
                        : nextSession.teacherName
                          ? ` - Tutor: ${nextSession.teacherName}`
                          : ""}
                    </p>
                  </>
                ) : isAllFinished ? (
                  <p className="text-sm font-semibold leading-6 text-emerald-700">
                    Semua sesi telah selesai (Finish).
                  </p>
                ) : (
                  <p className="text-sm leading-6 text-muted-foreground">Jadwal belum tersedia.</p>
                )}
              </div>
            </div>

            <Button type="button" onClick={() => onOpenDetail(enrollment.id)} className="mt-5 h-11 w-full">
              {isTeacher ? "Lihat Jadwal Sesi" : "Detail Kelas"}
              <ArrowRight className="size-4" />
            </Button>
          </section>
        )
      })}
    </div>
  )
}

export function ClassesView({
  enrollments,
  detailEnrollment,
  session,
  isTeacher,
  profile,
  onOpenDetail,
  onBackToList,
  onSubmitted,
  refreshButton,
}: {
  enrollments: ClassEnrollment[]
  detailEnrollment: ClassEnrollment | null
  session: UserSession | null
  isTeacher?: boolean
  profile?: UserProfile | null
  onOpenDetail: (enrollmentId: string) => void
  onBackToList: () => void
  onSubmitted: () => Promise<void>
  refreshButton: ReactNode
}) {
  if (!detailEnrollment) {
    return (
      <div className="space-y-5">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
              {isTeacher ? "Jadwal Mengajar" : "Kelas Saya"}
            </h1>
            <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">
              {isTeacher
                ? "Daftar kelas dan jadwal mengajar yang diberikan oleh Admin."
                : "Kelas aktif dan jadwal belajar kamu."}
            </p>
          </div>
          {refreshButton}
        </header>
        <ClassListView
          enrollments={enrollments}
          onOpenDetail={onOpenDetail}
          isTeacher={isTeacher}
          profile={profile}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={onBackToList} className="w-fit">
          <ChevronLeft className="size-4" />
          {isTeacher ? "Kembali ke Jadwal Mengajar" : "Kembali ke Kelas"}
        </Button>
        {refreshButton}
      </div>
      <NextSchedulePanel enrollment={detailEnrollment} isTeacher={isTeacher} profile={profile} />
      {!isTeacher && <RescheduleRequestSummaryBanner enrollment={detailEnrollment} />}
      <ScheduleList
        enrollment={detailEnrollment}
        isTeacher={isTeacher}
        profile={profile}
        userSession={session}
        onSubmitted={onSubmitted}
        headerAction={
          !isTeacher ? (
            <RescheduleDialogButton
              enrollment={detailEnrollment}
              session={session}
              onSubmitted={onSubmitted}
            />
          ) : undefined
        }
      />
    </div>
  )
}
