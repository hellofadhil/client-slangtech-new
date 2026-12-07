import { useEffect, useState, type ReactNode } from "react"
import { Banknote, Check, CheckCircle2, Copy, CreditCard, Ticket } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { manualPaymentAccount } from "@/features/enrollments/services/enrollments"
import {
  formatPrice,
  formatScheduleDay,
  getEnrollmentDisplayName,
  getEnrollmentSelectedPrice,
  getPaymentDescription,
  getPaymentMethodLabel,
  getPaymentReferenceDate,
  paymentStatusMeta,
  type DashboardEnrollment,
} from "./dashboard-meta"
import { StatusBadge } from "./dashboard-nav"
import { EmptyDashboard } from "./next-schedule-panel"

export function CopyAccountButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success("Nomor rekening berhasil disalin")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Gagal menyalin nomor rekening")
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-white px-2.5 py-1 text-xs font-bold text-primary transition hover:bg-brand-mint active:scale-95"
      title="Salin nomor rekening"
    >
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      <span>{copied ? "Tersalin!" : "Salin Rekening"}</span>
    </button>
  )
}

export function PaymentPanel({ enrollment }: { enrollment: DashboardEnrollment }) {
  const paymentMeta = paymentStatusMeta[enrollment.payment.status]
  const paymentDate = getPaymentReferenceDate(enrollment)
  const displayName = getEnrollmentDisplayName(enrollment)
  const selectedPrice = getEnrollmentSelectedPrice(enrollment)
  const isUnpaidOrPending =
    (enrollment.payment.status as string) === "unpaid" ||
    enrollment.payment.status === "pending" ||
    enrollment.payment.status === "waiting_confirmation"

  return (
    <section className="rounded-xl border border-border bg-white p-5 shadow-sm transition hover:border-primary/20 hover:shadow-md sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-mint text-primary">
            {enrollment.payment.status === "paid" ? (
              <CheckCircle2 className="size-5" />
            ) : enrollment.payment.method === "free" ? (
              <Ticket className="size-5" />
            ) : enrollment.payment.method === "manual" ? (
              <Banknote className="size-5" />
            ) : (
              <CreditCard className="size-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="break-words text-base font-black leading-6 text-foreground">
              {displayName}
            </p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {getPaymentDescription(enrollment.payment.status)}
            </p>
          </div>
        </div>
        <div className="shrink-0 sm:pt-1">
          <StatusBadge label={paymentMeta.label} className={paymentMeta.className} />
        </div>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Pembayaran</p>
            <p className="mt-1 text-2xl font-black tracking-normal text-foreground">
              {formatPrice(enrollment.payment.amount || selectedPrice)}
            </p>
          </div>
          {isUnpaidOrPending && enrollment.payment.method === "manual" && (
            <CopyAccountButton text={manualPaymentAccount.accountNumber} />
          )}
        </div>

        {isUnpaidOrPending && enrollment.payment.method === "manual" && (
          <div className="mt-4 rounded-lg border border-primary/20 bg-brand-mint/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-muted-foreground">{manualPaymentAccount.bankName}</p>
                <p className="mt-0.5 text-base font-black tracking-wide text-foreground">
                  {manualPaymentAccount.accountNumber}
                </p>
                <p className="text-xs text-muted-foreground">a.n. {manualPaymentAccount.accountHolderName}</p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-brand-surface px-3 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Tanggal</p>
            <p className="mt-1 break-words text-sm font-black text-foreground">{formatScheduleDay(paymentDate)}</p>
          </div>

          <div className="rounded-lg border border-border bg-brand-surface px-3 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Metode</p>
            <p className="mt-1 break-words text-sm font-black text-foreground">{getPaymentMethodLabel(enrollment)}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function PaymentsView({
  enrollments,
  refreshButton,
}: {
  enrollments: DashboardEnrollment[]
  refreshButton: ReactNode
}) {
  const itemsPerPage = 6
  const [currentPage, setCurrentPage] = useState(1)
  const paymentHistory = [...enrollments].sort((firstEnrollment, secondEnrollment) => {
    const firstDate = new Date(getPaymentReferenceDate(firstEnrollment)).getTime()
    const secondDate = new Date(getPaymentReferenceDate(secondEnrollment)).getTime()

    return (Number.isNaN(secondDate) ? 0 : secondDate) - (Number.isNaN(firstDate) ? 0 : firstDate)
  })
  const totalPages = Math.max(1, Math.ceil(paymentHistory.length / itemsPerPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginatedPayments = paymentHistory.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage,
  )

  useEffect(() => {
    setCurrentPage(1)
  }, [enrollments.length])

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
            Riwayat Payment
          </h1>
          <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">
            Semua pembayaran terakhir dari pendaftaran kelas dan event kamu.
          </p>
        </div>
        {refreshButton}
      </header>

      {paymentHistory.length === 0 ? (
        <EmptyDashboard />
      ) : (
        <div className="grid gap-4">
          {paginatedPayments.map((enrollment) => (
            <PaymentPanel key={enrollment.id} enrollment={enrollment} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-muted-foreground">
            Halaman {safeCurrentPage} dari {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              Sebelumnya
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
