"use client"

import { motion } from "framer-motion"
import { Heart } from "lucide-react"
import { cn } from "@/lib/utils"
import { Marquee } from "@/components/magicui/marquee"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface ReviewItem {
  name: string
  role: string
  language: string
  initials: string
  body: string
}

const reviews: ReviewItem[] = [
  {
    name: "Eva Wahyuningtyas",
    role: "Calon Pekerja Migran Indonesia",
    language: "Mandarin",
    initials: "EW",
    body: "SlangTech sangat membantu proses belajar Mandarin saya. Laoshi-nya sabar, materinya runtut, dan mudah dipahami dari nol.",
  },
  {
    name: "Hanik Asrofah",
    role: "Pekerja Migran Indonesia, Hong Kong",
    language: "English",
    initials: "HA",
    body: "Dulu saya kesulitan berkomunikasi dalam bahasa Inggris. Dengan SlangTech, saya jadi lebih percaya diri dan bisa belajar fleksibel dari mana saja.",
  },
  {
    name: "Elia Zuzana",
    role: "Pekerja Migran Indonesia, Hong Kong",
    language: "Cantonese",
    initials: "EZ",
    body: "Saya belajar bahasa Kanton di SlangTech dan sangat senang. Gurunya ramah, sabar, dan cara mengajarnya langsung dipraktikkan.",
  },
  {
    name: "Andayani",
    role: "Buruh Migran Indonesia",
    language: "Mandarin",
    initials: "AN",
    body: "SlangTech membantu saya meningkatkan kemampuan bahasa di sela kesibukan kerja. Jadwalnya sangat membantu pekerja seperti saya.",
  },
  {
    name: "Siti Nurhaliza",
    role: "Karyawan Swasta, Jakarta",
    language: "Japanese",
    initials: "SN",
    body: "Belajar bahasa Jepang dasar jadi jauh lebih terarah. Setiap pertemuan ada latihan percakapan yang bikin pelafalan makin natural.",
  },
  {
    name: "Rina Marlina",
    role: "Pekerja Migran Indonesia, Taiwan",
    language: "Mandarin",
    initials: "RM",
    body: "Belajar bahasa di SlangTech seru dan fleksibel. Kosakata baru langsung dipraktikkan, bikin percakapan kerja jadi jauh lebih lancar.",
  },
]

const firstRow = reviews.slice(0, 3)
const secondRow = reviews.slice(3, 6)

const ReviewCard = ({
  name,
  role,
  language,
  initials,
  body,
}: ReviewItem) => {
  return (
    <figure
      className={cn(
        "relative flex h-full w-[310px] sm:w-[360px] flex-col justify-between overflow-hidden rounded-xl border p-5 shadow-2xs transition-all duration-300",
        "border-border bg-card hover:border-primary/50 hover:shadow-md",
        "dark:border-white/10 dark:bg-card dark:hover:border-primary/60"
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="size-10 ring-2 ring-primary/15">
              <AvatarFallback className="bg-brand-mint text-brand-green-deep text-xs font-extrabold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <figcaption className="text-sm font-bold text-foreground truncate">
                {name}
              </figcaption>
              <p className="text-xs font-medium text-muted-foreground truncate">{role}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-primary/15 bg-brand-mint/70 px-2.5 py-0.5 text-[11px] font-bold text-brand-green-deep">
            {language}
          </span>
        </div>
        <blockquote className="mt-3.5 text-sm leading-relaxed text-foreground/90">
          &ldquo;{body}&rdquo;
        </blockquote>
      </div>
    </figure>
  )
}

export function TestimonialSection() {
  return (
    <section id="testimonials" className="relative overflow-hidden bg-brand-surface py-20">
      <div className="mx-auto max-w-7xl px-6 mb-12">
        <motion.div
          className="mx-auto max-w-2xl text-center space-y-4"
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.25, 0.4, 0.25, 1] }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-semibold tracking-wide text-primary shadow-2xs">
            <Heart className="size-3.5 fill-current" />
            Dipercaya Ratusan Peserta
          </div>

          <h2 className="text-3xl font-black leading-[1.05] tracking-normal text-foreground md:text-5xl">
            Cerita dari <span className="text-primary">Peserta Kami</span>
          </h2>
          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Pengalaman nyata para peserta dalam membangun percaya diri, pelafalan, dan kemampuan komunikasi setiap hari.
          </p>
        </motion.div>
      </div>

      <div className="relative flex w-full flex-col items-center justify-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 sm:w-24 bg-gradient-to-r from-brand-surface to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 sm:w-24 bg-gradient-to-l from-brand-surface to-transparent"
        />

        <Marquee pauseOnHover className="[--duration:34s] py-2">
          {firstRow.map((review) => (
            <ReviewCard key={`r1-${review.name}`} {...review} />
          ))}
        </Marquee>
        <Marquee reverse pauseOnHover className="[--duration:34s] py-2">
          {secondRow.map((review) => (
            <ReviewCard key={`r2-${review.name}`} {...review} />
          ))}
        </Marquee>
      </div>
    </section>
  )
}

export { TestimonialSection as MarqueeDemo }
export default TestimonialSection
