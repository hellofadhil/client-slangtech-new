import { Suspense } from "react"
import { HomeDashboard } from "@/features/home/components/home-dashboard"
import { Navigation } from "@/components/layout/navigation"

export default function LearningHomePage() {
  return (
    <main className="min-h-screen bg-brand-surface">
      <Navigation />
      <Suspense fallback={<div className="min-h-screen bg-brand-surface pt-28" />}>
        <HomeDashboard />
      </Suspense>
    </main>
  )
}
