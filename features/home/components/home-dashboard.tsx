"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { AlertCircle, ArrowRight, BookOpen, CalendarClock, Wallet } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { LoadingCard } from "@/components/ui/spinner"
import { createAuthRedirectPath } from "@/features/auth/services/auth-redirect"
import {
  getUserEnrollmentOverview,
  type ClassEnrollment,
  type EventEnrollment,
} from "@/features/enrollments/services/enrollments"
import {
  getUserProfile,
  getValidSession,
  isProfileComplete,
  type UserProfile,
  type UserSession,
} from "@/features/auth/services/firebase-auth"
import {
  ENROLLMENT_ACTIVE_TAB_REFRESH_THROTTLE_MS,
  formatScheduleDay,
  formatScheduleTime,
  getActiveClassEnrollments,
  getFirstName,
  getNextSession,
  VALID_DASHBOARD_VIEWS,
  type DashboardView,
  type GuardState,
} from "./dashboard-meta"
import {
  DashboardBottomNav,
  DashboardRefreshButton,
  DashboardSidebarNav,
} from "./dashboard-nav"
import {
  EmptyDashboard,
  EnrollmentSelector,
  NextSchedulePanel,
} from "./next-schedule-panel"
import { PaymentsView } from "./payments-view"
import { ClassesView } from "./classes-view"
import { EventsView } from "./events-view"
import { ProfileView } from "./profile-view"

function DashboardHomeView({
  selectedEnrollment,
  activeClassEnrollments,
  onSelectEnrollment,
  enrollments,
  eventEnrollments,
  pendingPaymentsCount,
  profile,
  session,
  isTeacher,
  onOpenClasses,
  onOpenPayments,
  onOpenEvents,
  refreshButton,
}: {
  selectedEnrollment: ClassEnrollment | null
  activeClassEnrollments: ClassEnrollment[]
  onSelectEnrollment: (enrollmentId: string) => void
  enrollments: ClassEnrollment[]
  eventEnrollments: EventEnrollment[]
  pendingPaymentsCount: number
  profile: UserProfile | null
  session: UserSession | null
  isTeacher?: boolean
  onOpenClasses: () => void
  onOpenPayments: () => void
  onOpenEvents: () => void
  refreshButton: ReactNode
}) {
  const activeClassCount = enrollments.filter((enrollment) => enrollment.status === "confirmed").length
  const activeEventCount = eventEnrollments.filter((enrollment) => enrollment.status !== "cancelled").length
  const nextSession = selectedEnrollment
    ? getNextSession(selectedEnrollment.schedule?.sessions ?? [])
    : null
  const nextSessionSummary = isTeacher
    ? nextSession
      ? `Jadwal mengajar berikutnya: ${nextSession.title || `Sesi ${nextSession.sessionNumber}`} - ${formatScheduleDay(
          nextSession.startsAt,
          nextSession.timezone,
        )}, ${formatScheduleTime(nextSession.startsAt, nextSession.timezone)}`
      : "Jadwal sesi mengajar akan muncul di sini setelah diberikan oleh Admin LKP SlangTech."
    : nextSession
      ? `${nextSession.title || `Sesi ${nextSession.sessionNumber}`} - ${formatScheduleDay(
          nextSession.startsAt,
          nextSession.timezone,
        )}, ${formatScheduleTime(nextSession.startsAt, nextSession.timezone)}`
      : "Jadwal kelas kamu akan muncul di sini begitu admin mengatur sesi."

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
            Halo, {isTeacher ? `Guru ${getFirstName(profile, session)}` : getFirstName(profile, session)}
          </h1>
          <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">
            {nextSessionSummary}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {refreshButton}
          <Button type="button" variant="outline" onClick={onOpenClasses} className="hidden sm:inline-flex">
            {isTeacher ? "Jadwal Mengajar" : "Kelas Saya"}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </header>

      {!isTeacher && pendingPaymentsCount > 0 && (
        <section className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <AlertCircle className="size-5" />
            </div>
            <div>
              <p className="text-sm font-black text-amber-950">
                {pendingPaymentsCount} Pembayaran Menunggu Penyelesaian / Konfirmasi
              </p>
              <p className="mt-0.5 text-xs leading-5 text-amber-800">
                Cek detail nomor rekening transfer atau status verifikasi admin di menu Payment.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={onOpenPayments}
            className="w-full shrink-0 bg-amber-700 font-bold text-white hover:bg-amber-800 sm:w-fit"
          >
            <Wallet className="size-4" />
            Cek Payment
          </Button>
        </section>
      )}

      {!isTeacher && selectedEnrollment && activeClassEnrollments.length > 1 && (
        <EnrollmentSelector
          enrollments={activeClassEnrollments}
          selectedEnrollmentId={selectedEnrollment.id}
          onSelect={onSelectEnrollment}
        />
      )}

      {selectedEnrollment ? (
        <NextSchedulePanel enrollment={selectedEnrollment} isTeacher={isTeacher} profile={profile} />
      ) : (
        <EmptyDashboard isTeacher={isTeacher} />
      )}

      {selectedEnrollment && (
        <div className={isTeacher || activeEventCount === 0 ? "grid gap-4" : "grid gap-4 md:grid-cols-2"}>
          <section className="flex flex-col justify-between rounded-xl border border-border bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-muted-foreground">{isTeacher ? "Jadwal Mengajar" : "Kelas Saya"}</p>
                <h2 className="mt-2 text-2xl font-black tracking-normal text-foreground">
                  {activeClassCount} {isTeacher ? "Kelas Terjadwal" : "Kelas Aktif"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Program: <strong className="text-foreground">{selectedEnrollment.classSnapshot.displayName}</strong>
                  {isTeacher && selectedEnrollment.studentSnapshot?.fullName
                    ? ` • Siswa: ${selectedEnrollment.studentSnapshot.fullName}`
                    : ""}
                </p>
              </div>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-mint text-primary">
                <BookOpen className="size-5" />
              </div>
            </div>
            <Button type="button" variant="outline" onClick={onOpenClasses} className="mt-6 h-11 w-full">
              {isTeacher ? "Lihat Seluruh Jadwal Mengajar" : "Lihat Detail Kelas"}
              <ArrowRight className="size-4" />
            </Button>
          </section>

          {!isTeacher && activeEventCount > 0 && (
            <section className="flex flex-col justify-between rounded-xl border border-border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-muted-foreground">Event Saya</p>
                  <h2 className="mt-2 text-2xl font-black tracking-normal text-foreground">
                    {activeEventCount} Event Terdaftar
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Lihat jadwal sesi event dan kirim absensi dokumentasi kehadiranmu.
                  </p>
                </div>
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-mint text-primary">
                  <CalendarClock className="size-5" />
                </div>
              </div>
              <Button type="button" variant="outline" onClick={onOpenEvents} className="mt-6 h-11 w-full">
                Lihat Detail Event
                <ArrowRight className="size-4" />
              </Button>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

export function HomeDashboard() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [guardState, setGuardState] = useState<GuardState>("checking")
  const [session, setSession] = useState<UserSession | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [enrollments, setEnrollments] = useState<ClassEnrollment[]>([])
  const [eventEnrollments, setEventEnrollments] = useState<EventEnrollment[]>([])
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [isRefreshing, setIsRefreshing] = useState(false)

  const profileRef = useRef<UserProfile | null>(null)
  profileRef.current = profile
  const refreshInFlightRef = useRef(false)
  const lastActiveTabRefreshAtRef = useRef(0)

  const isTeacher = profile?.role === "teacher"
  const rawTab = searchParams.get("tab") as DashboardView | null
  const resolvedTab: DashboardView =
    rawTab && VALID_DASHBOARD_VIEWS.includes(rawTab) ? rawTab : "home"
  const activeView: DashboardView =
    isTeacher && (resolvedTab === "payments" || resolvedTab === "events") ? "home" : resolvedTab
  const selectedClassDetailId = searchParams.get("classId") ?? ""
  const selectedEventDetailId = searchParams.get("eventId") ?? ""

  const updateDashboardUrl = useCallback(
    (
      next: { tab?: DashboardView; classId?: string; eventId?: string },
      mode: "push" | "replace" = "push",
    ) => {
      const params = new URLSearchParams(searchParams.toString())

      if (next.tab) {
        if (next.tab === "home") {
          params.delete("tab")
        } else {
          params.set("tab", next.tab)
        }
      }

      if (next.classId !== undefined) {
        if (next.classId) {
          params.set("classId", next.classId)
        } else {
          params.delete("classId")
        }
      }

      if (next.eventId !== undefined) {
        if (next.eventId) {
          params.set("eventId", next.eventId)
        } else {
          params.delete("eventId")
        }
      }

      const query = params.toString()
      const targetUrl = query ? `${pathname}?${query}` : pathname

      if (mode === "replace") {
        router.replace(targetUrl, { scroll: false })
      } else {
        router.push(targetUrl, { scroll: false })
      }
    },
    [pathname, router, searchParams],
  )

  const selectedEnrollment = useMemo(() => {
    return (
      enrollments.find((enrollment) => enrollment.id === selectedEnrollmentId) ??
      enrollments.find((enrollment) => enrollment.status === "confirmed") ??
      enrollments[0] ??
      null
    )
  }, [enrollments, selectedEnrollmentId])

  const activeClassEnrollments = useMemo(() => getActiveClassEnrollments(enrollments), [enrollments])
  const paymentEnrollments = useMemo(
    () => [...enrollments, ...eventEnrollments],
    [enrollments, eventEnrollments],
  )
  const pendingPaymentsCount = useMemo(() => {
    return paymentEnrollments.filter((enrollment) => {
      const status = enrollment.payment.status as string
      return status === "unpaid" || status === "pending" || status === "waiting_confirmation"
    }).length
  }, [paymentEnrollments])

  const detailEnrollment = useMemo(() => {
    return activeClassEnrollments.find((enrollment) => enrollment.id === selectedClassDetailId) ?? null
  }, [activeClassEnrollments, selectedClassDetailId])

  const detailEventEnrollment = useMemo(() => {
    return eventEnrollments.find((enrollment) => enrollment.id === selectedEventDetailId) ?? null
  }, [eventEnrollments, selectedEventDetailId])

  const loadEnrollments = useCallback(
    async (activeSession: UserSession, userProfile?: UserProfile | null) => {
      const effectiveProfile = userProfile !== undefined ? userProfile : profileRef.current
      const isTeacherUser = effectiveProfile?.role === "teacher"
      const { classEnrollments, eventEnrollments: fetchedEventEnrollments } =
        await getUserEnrollmentOverview(activeSession, effectiveProfile)

      setEnrollments(classEnrollments)
      setEventEnrollments(isTeacherUser ? [] : fetchedEventEnrollments)
      setSelectedEnrollmentId((currentId) => {
        if (currentId && classEnrollments.some((enrollment) => enrollment.id === currentId)) {
          return currentId
        }

        const confirmedClass = classEnrollments.find((enrollment) => enrollment.status === "confirmed")
        return confirmedClass?.id ?? classEnrollments[0]?.id ?? ""
      })
    },
    [],
  )

  const refreshEnrollments = useCallback(
    async ({
      reportError = false,
    }: {
      reportError?: boolean
    } = {}) => {
      if (refreshInFlightRef.current) {
        return
      }

      refreshInFlightRef.current = true
      setIsRefreshing(true)

      try {
        const validSession = await getValidSession()

        if (!validSession) {
          setGuardState("redirecting")
          router.replace(createAuthRedirectPath("/login", "/home"))
          return
        }

        setSession(validSession)
        await loadEnrollments(validSession, profileRef.current)
        setErrorMessage("")
      } catch (error) {
        if (reportError) {
          setErrorMessage(
            error instanceof Error ? error.message : "Data kelas dan event belum bisa dimuat ulang.",
          )
        }
      } finally {
        refreshInFlightRef.current = false
        setIsRefreshing(false)
      }
    },
    [loadEnrollments, router],
  )

  useEffect(() => {
    let isMounted = true

    async function prepareDashboard() {
      const validSession = await getValidSession().catch(() => null)

      if (!isMounted) {
        return
      }

      if (!validSession) {
        setGuardState("redirecting")
        router.replace(createAuthRedirectPath("/login", "/home"))
        return
      }

      const existingProfile = await getUserProfile(validSession).catch(() => null)

      if (!isMounted) {
        return
      }

      setSession(validSession)
      setProfile(existingProfile)
      profileRef.current = existingProfile

      if (!isProfileComplete(existingProfile) && rawTab !== "profile") {
        updateDashboardUrl({ tab: "profile", classId: "", eventId: "" }, "replace")
      }

      try {
        await loadEnrollments(validSession, existingProfile)
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Data kelas dan event belum bisa dimuat.")
      }

      if (isMounted) {
        setGuardState("ready")
      }
    }

    prepareDashboard()

    return () => {
      isMounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadEnrollments, router])

  useEffect(() => {
    if (guardState !== "ready" || !session) {
      return
    }

    const refreshAfterReturningToTab = () => {
      if (document.visibilityState !== "visible") {
        return
      }

      const now = Date.now()

      if (now - lastActiveTabRefreshAtRef.current < ENROLLMENT_ACTIVE_TAB_REFRESH_THROTTLE_MS) {
        return
      }

      lastActiveTabRefreshAtRef.current = now
      void refreshEnrollments()
    }

    window.addEventListener("focus", refreshAfterReturningToTab)
    window.addEventListener("online", refreshAfterReturningToTab)
    window.addEventListener("pageshow", refreshAfterReturningToTab)
    document.addEventListener("visibilitychange", refreshAfterReturningToTab)

    return () => {
      window.removeEventListener("focus", refreshAfterReturningToTab)
      window.removeEventListener("online", refreshAfterReturningToTab)
      window.removeEventListener("pageshow", refreshAfterReturningToTab)
      document.removeEventListener("visibilitychange", refreshAfterReturningToTab)
    }
  }, [guardState, refreshEnrollments, session])

  useEffect(() => {
    if (isTeacher && (resolvedTab === "payments" || resolvedTab === "events")) {
      updateDashboardUrl({ tab: "home", classId: "", eventId: "" }, "replace")
    }
  }, [isTeacher, resolvedTab, updateDashboardUrl])

  const handleRefresh = async () => {
    if (!session) {
      return
    }

    setErrorMessage("")
    await refreshEnrollments({ reportError: true })
  }

  const scrollDashboardToTop = () => {
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "smooth" })
    })
  }

  const handleChangeView = (view: DashboardView) => {
    if (isTeacher && (view === "payments" || view === "events")) {
      updateDashboardUrl({ tab: "home", classId: "", eventId: "" })
      scrollDashboardToTop()
      return
    }

    updateDashboardUrl({
      tab: view,
      classId: view === "classes" ? "" : undefined,
      eventId: view === "events" ? "" : undefined,
    })
    scrollDashboardToTop()

    if (guardState === "ready" && session) {
      void refreshEnrollments()
    }
  }

  const handleOpenClassDetail = (enrollmentId: string) => {
    updateDashboardUrl({ tab: "classes", classId: enrollmentId, eventId: "" })
    scrollDashboardToTop()
  }

  const handleBackToClassList = () => {
    updateDashboardUrl({ tab: "classes", classId: "" })
    scrollDashboardToTop()
  }

  const handleOpenEventDetail = (enrollmentId: string) => {
    updateDashboardUrl({ tab: "events", eventId: enrollmentId, classId: "" })
    scrollDashboardToTop()
  }

  const handleBackToEventList = () => {
    updateDashboardUrl({ tab: "events", eventId: "" })
    scrollDashboardToTop()
  }

  if (guardState !== "ready") {
    if (guardState === "redirecting") {
      return (
        <div className="mx-auto w-full max-w-xl px-6 pb-16 pt-28 md:pt-32">
          <LoadingCard
            title="Mengarahkan akun..."
            description="Kami cek sesi, profil, dan data kelas serta event kamu dulu."
          />
        </div>
      )
    }

    return (
      <div className="bg-brand-surface px-6 pb-32 pt-24 lg:pb-16 lg:pt-28">
        <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-4 rounded-xl border border-border bg-white p-4 shadow-sm">
              <div className="space-y-2 rounded-lg bg-brand-surface p-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-44" />
              </div>
              <div className="space-y-1 pt-2">
                {Array.from({ length: 5 }, (_, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg p-3">
                    <Skeleton className="size-5 rounded-md" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <main className="min-w-0 space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-72" />
              </div>
              <Skeleton className="size-10 rounded-lg" />
            </div>

            <div className="relative space-y-6 overflow-hidden rounded-xl border border-border bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-7 w-60" />
                  <Skeleton className="h-4 w-36" />
                </div>
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
              </div>
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>

            <div className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-36 rounded-lg" />
                <Skeleton className="h-36 rounded-lg" />
              </div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  const refreshButton = (
    <DashboardRefreshButton isRefreshing={isRefreshing} onRefresh={handleRefresh} />
  )

  return (
    <div className="bg-brand-surface px-6 pb-32 pt-24 lg:pb-16 lg:pt-28">
      <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <DashboardSidebarNav
          activeView={activeView}
          onChange={handleChangeView}
          profile={profile}
          session={session}
          isTeacher={isTeacher}
          pendingPaymentsCount={pendingPaymentsCount}
        />

        <main className="min-w-0 space-y-6">
          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          {activeView === "home" && (
            <DashboardHomeView
              selectedEnrollment={selectedEnrollment}
              activeClassEnrollments={activeClassEnrollments}
              onSelectEnrollment={setSelectedEnrollmentId}
              enrollments={enrollments}
              eventEnrollments={eventEnrollments}
              pendingPaymentsCount={pendingPaymentsCount}
              profile={profile}
              session={session}
              isTeacher={isTeacher}
              onOpenClasses={() => handleChangeView("classes")}
              onOpenPayments={() => handleChangeView("payments")}
              onOpenEvents={() => handleChangeView("events")}
              refreshButton={refreshButton}
            />
          )}

          {activeView === "payments" && !isTeacher && (
            <PaymentsView enrollments={paymentEnrollments} refreshButton={refreshButton} />
          )}

          {activeView === "classes" && (
            <ClassesView
              enrollments={activeClassEnrollments}
              detailEnrollment={detailEnrollment}
              session={session}
              isTeacher={isTeacher}
              profile={profile}
              onOpenDetail={handleOpenClassDetail}
              onBackToList={handleBackToClassList}
              onSubmitted={handleRefresh}
              refreshButton={refreshButton}
            />
          )}

          {activeView === "events" && !isTeacher && (
            <EventsView
              enrollments={eventEnrollments}
              detailEnrollment={detailEventEnrollment}
              session={session}
              onOpenDetail={handleOpenEventDetail}
              onBackToList={handleBackToEventList}
              onSubmitted={handleRefresh}
              refreshButton={refreshButton}
            />
          )}

          {activeView === "profile" && (
            <ProfileView
              profile={profile}
              session={session}
              onProfileUpdated={(updatedProfile) => {
                setProfile(updatedProfile)
                profileRef.current = updatedProfile
                updateDashboardUrl({ tab: "profile" }, "replace")
              }}
              refreshButton={refreshButton}
            />
          )}
        </main>
      </div>

      <DashboardBottomNav
        activeView={activeView}
        onChange={handleChangeView}
        isTeacher={isTeacher}
        pendingPaymentsCount={pendingPaymentsCount}
      />
    </div>
  )
}
