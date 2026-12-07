"use client"

import { motion, useScroll, useTransform, useSpring } from "framer-motion"
import { useRef } from "react"
import Link from "next/link"
import { ArrowRight, MessageCircle, ShieldCheck } from "lucide-react"
import { useIsMobile } from "@/hooks/use-mobile"

import { DotPattern } from "@/components/ui/dot-pattern"
import { cn } from "@/lib/utils"

const springConfig = { stiffness: 100, damping: 30, restDelta: 0.001 }

const WHATSAPP_CONSULT_MESSAGE = encodeURIComponent(
  "Halo LKP SlangTech, saya ingin menjadwalkan konsultasi mengenai pilihan kelas bahasa yang cocok untuk saya."
)

const WHATSAPP_CONSULT_URL = `https://api.whatsapp.com/send/?phone=6282122210770&text=${WHATSAPP_CONSULT_MESSAGE}&type=phone_number&app_absent=0`

const fadeUpVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.09,
      duration: 0.7,
      ease: [0.25, 0.4, 0.25, 1] as const,
    },
  }),
}

export function HeroSection() {
  const ref = useRef(null)
  const isMobile = useIsMobile()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  })

  const rawTextX1 = useTransform(scrollYProgress, (v) => (isMobile ? 0 : v * -50))
  const textX1 = useSpring(rawTextX1, springConfig)

  const rawTextX2 = useTransform(scrollYProgress, (v) => (isMobile ? 0 : v * 50))
  const textX2 = useSpring(rawTextX2, springConfig)

  const rawOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0])
  const opacity = useSpring(rawOpacity, springConfig)

  return (
    <section
      id="hero"
      ref={ref}
      className="relative min-h-[85vh] md:min-h-screen flex items-center justify-center overflow-hidden bg-background md:noise-overlay"
    >
      {/* Fixed navbar height background */}
      <div className="absolute inset-x-0 top-0 h-20 bg-brand-mint/70" />

      {/* Dot Pattern from Magic UI (positioned below navbar with radial center fade) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-20 bottom-0 overflow-hidden">
        <DotPattern
          width={22}
          height={22}
          cx={1}
          cy={1}
          cr={1.25}
          className={cn(
            "text-brand-green/35",
            "[mask-image:radial-gradient(360px_circle_at_center,white,transparent)] md:[mask-image:radial-gradient(620px_circle_at_center,white,transparent)]"
          )}
        />
      </div>

      {/* Background glow circle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[420px] md:size-[650px] rounded-full bg-brand-mint/65 blur-[100px]"
      />

      <div className="relative z-10 max-w-4xl mx-auto px-6 pt-28 pb-24 md:pt-36 md:pb-32 text-center">
        <motion.div style={{ opacity }} className="space-y-6 md:space-y-7 flex flex-col items-center">
          <motion.div
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/90 px-4 py-1.5 text-xs sm:text-sm font-semibold text-brand-green-deep shadow-2xs backdrop-blur-xs"
          >
            <ShieldCheck className="size-4 text-primary shrink-0" />
            <span>Lembaga Kursus &amp; Pelatihan Bahasa Online</span>
          </motion.div>

          <div className="space-y-2 md:space-y-3 overflow-hidden">
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-normal text-foreground leading-[1.02] md:leading-[0.96]">
              <motion.span
                style={{ x: textX1 }}
                className="block overflow-hidden"
              >
                <motion.span
                  variants={fadeUpVariants}
                  initial="hidden"
                  animate="visible"
                  custom={1}
                  className="inline-block"
                >
                  Tingkatkan Bahasamu
                </motion.span>
              </motion.span>
              <motion.span
                style={{ x: textX2 }}
                className="block overflow-hidden text-brand-green-deep"
              >
                <motion.span
                  variants={fadeUpVariants}
                  initial="hidden"
                  animate="visible"
                  custom={2}
                  className="inline-block"
                >
                  Dengan Percaya Diri
                </motion.span>
              </motion.span>
            </h1>
            <motion.p
              variants={fadeUpVariants}
              initial="hidden"
              animate="visible"
              custom={3}
              className="text-base sm:text-lg md:text-xl text-muted-foreground leading-relaxed tracking-normal pt-3 max-w-xl mx-auto"
            >
              Belajar interaktif bersama tutor berpengalaman — dirancang untuk pemula, pekerja, maupun kamu yang ingin lancar berkomunikasi setiap hari.
            </motion.p>
          </div>

          <motion.div
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            custom={4}
            className="flex flex-wrap justify-center gap-3 pt-1"
          >
            <Link href="#classes">
              <motion.span
                className="bg-primary text-primary-foreground px-6 py-3.5 rounded-full font-bold text-sm tracking-wide flex items-center gap-2 group relative overflow-hidden shadow-md shadow-primary/25 hover:bg-brand-green-strong transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <span className="relative z-10">Lihat Pilihan Kelas</span>
                <ArrowRight className="relative z-10 w-4 h-4 transition-transform group-hover:translate-x-1" />
              </motion.span>
            </Link>
            <Link
              href={WHATSAPP_CONSULT_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <motion.span
                className="flex items-center gap-2 border border-border bg-white text-foreground px-6 py-3.5 rounded-full font-bold text-sm tracking-wide relative overflow-hidden shadow-sm hover:border-primary/40 hover:bg-brand-mint hover:text-brand-green-strong transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <MessageCircle className="w-4 h-4 text-primary" />
                <span>Jadwalkan Konsultasi</span>
              </motion.span>
            </Link>
          </motion.div>

          <motion.div
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            custom={5}
            className="flex flex-wrap items-center justify-center gap-2.5 pt-3 max-w-xl mx-auto"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Pilihan Bahasa:
            </span>
            {["Mandarin", "Cantonese", "English", "Japanese"].map((language, i) => (
              <motion.div
                key={language}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 + i * 0.07, duration: 0.4 }}
              >
                <Link
                  href="/classes"
                  className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-white/95 px-3.5 py-1.5 text-sm font-semibold text-foreground shadow-2xs backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-brand-mint/60 hover:text-brand-green-deep"
                >
                  <span className="size-1.5 rounded-full bg-primary" />
                  {language}
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
