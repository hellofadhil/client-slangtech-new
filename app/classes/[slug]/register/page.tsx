import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Footer } from "@/components/layout/footer"
import { Navigation } from "@/components/layout/navigation"
import { ClassRegistrationForm } from "@/features/classes/components/class-registration-form"
import { getClassBySlugOrId } from "@/features/classes/services/classes"

type ClassRegistrationPageProps = {
  params: Promise<{
    slug: string
  }>
}

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: ClassRegistrationPageProps): Promise<Metadata> {
  const { slug } = await params
  const classItem = await getClassBySlugOrId(slug)

  if (!classItem) {
    return {
      title: "Pendaftaran Kelas Tidak Ditemukan",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const name = classItem.name.id || classItem.name.en || classItem.name.zh

  return {
    title: `Daftar ${name}`,
    description: `Formulir pendaftaran ${name} di LKP SlangTech.`,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function ClassRegistrationPage({ params }: ClassRegistrationPageProps) {
  const { slug } = await params
  const classItem = await getClassBySlugOrId(slug)

  if (!classItem) {
    notFound()
  }

  return (
    <main className="min-h-screen bg-background">
      <Navigation />
      <div className="mx-auto w-full max-w-4xl px-6 pb-16 pt-28 md:pt-32">
        <ClassRegistrationForm classItem={classItem} />
      </div>
      <Footer />
    </main>
  )
}
