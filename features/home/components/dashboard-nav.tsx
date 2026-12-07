import { RefreshCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { isProfileComplete, type UserProfile, type UserSession } from "@/features/auth/services/firebase-auth"
import { cn } from "@/lib/utils"
import { getNavItems, type DashboardView } from "./dashboard-meta"

export function StatusBadge({
  label,
  className,
}: {
  label: string
  className: string
}) {
  return (
    <Badge variant="outline" className={cn("border text-sm hover:bg-transparent", className)}>
      {label}
    </Badge>
  )
}

export function DashboardRefreshButton({
  isRefreshing,
  onRefresh,
}: {
  isRefreshing: boolean
  onRefresh: () => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={onRefresh}
      disabled={isRefreshing}
      aria-label="Refresh data dashboard"
      title="Refresh data"
      className="size-10 shrink-0"
    >
      {isRefreshing ? <Spinner /> : <RefreshCcw className="size-4" />}
    </Button>
  )
}

export function DashboardSidebarNav({
  activeView,
  onChange,
  profile,
  session,
  isTeacher,
  pendingPaymentsCount = 0,
}: {
  activeView: DashboardView
  onChange: (view: DashboardView) => void
  profile: UserProfile | null
  session: UserSession | null
  isTeacher?: boolean
  pendingPaymentsCount?: number
}) {
  const navItems = getNavItems(isTeacher)
  const displayName = profile?.fullName || session?.displayName || session?.email || "Pengguna SlangTech"
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
  const profileReady = isProfileComplete(profile)

  return (
    <aside className="hidden lg:block">
      <div className="sticky top-28 space-y-4 rounded-xl border border-border bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-brand-surface p-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-green-deep text-sm font-black text-white">
            {initials || "ST"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black text-foreground">{displayName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="inline-block rounded-full bg-brand-mint px-2 py-0.5 text-xs font-bold text-primary">
                {isTeacher ? "Pengajar" : "Learner"}
              </span>
              {!profileReady && (
                <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                  Profil Belum Lengkap
                </span>
              )}
            </div>
          </div>
        </div>

        <nav aria-label="Dashboard navigation" className="grid gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = item.id === activeView
            const showPaymentBadge = item.id === "payments" && pendingPaymentsCount > 0

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onChange(item.id)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-3 text-left transition focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  isActive
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:bg-brand-mint hover:text-primary",
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="size-5 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-sm font-black">{item.label}</span>
                    <span
                      className={cn(
                        "block text-xs",
                        isActive ? "text-white/80" : "text-muted-foreground",
                      )}
                    >
                      {item.description}
                    </span>
                  </span>
                </span>
                {showPaymentBadge && (
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-black",
                      isActive ? "bg-white text-primary" : "bg-amber-100 text-amber-800",
                    )}
                  >
                    {pendingPaymentsCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </div>
    </aside>
  )
}

export function DashboardBottomNav({
  activeView,
  onChange,
  isTeacher,
  pendingPaymentsCount = 0,
}: {
  activeView: DashboardView
  onChange: (view: DashboardView) => void
  isTeacher?: boolean
  pendingPaymentsCount?: number
}) {
  const navItems = getNavItems(isTeacher)
  return (
    <nav
      aria-label="Dashboard mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.6rem)] pt-2 pointer-events-none lg:hidden"
    >
      <div className="mx-auto flex w-full max-w-md items-center justify-between rounded-2xl border border-white/80 bg-white/95 p-1.5 shadow-[0_12px_40px_rgba(7,95,56,0.14)] backdrop-blur-xl pointer-events-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.id === activeView
          const showPaymentBadge = item.id === "payments" && pendingPaymentsCount > 0

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onChange(item.id)}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center rounded-xl px-1 py-2 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                isActive
                  ? "bg-brand-mint text-primary font-black shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-brand-surface/80",
              )}
            >
              <div className="relative">
                <Icon
                  className={cn(
                    "size-5 transition-transform duration-200",
                    isActive ? "scale-110 text-primary" : "text-muted-foreground",
                  )}
                />
                {showPaymentBadge ? (
                  <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-black text-white">
                    {pendingPaymentsCount}
                  </span>
                ) : (
                  isActive && <span className="absolute -right-1 -top-1 size-1.5 rounded-full bg-primary" />
                )}
              </div>
              <span
                className={cn(
                  "mt-1 text-xs font-bold leading-none tracking-tight transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
