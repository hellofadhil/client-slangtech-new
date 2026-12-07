"use client"

import { motion, useInView } from "framer-motion"
import { useState, useRef, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.15,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 20,
    },
  },
}

const footerLinks = [
  {
    title: "Program Bahasa",
    links: [
      { label: "Mandarin", href: "/classes" },
      { label: "Cantonese", href: "/classes" },
      { label: "English", href: "/classes" },
      { label: "Japanese", href: "/classes" },
    ],
  },
  {
    title: "Menu Utama",
    links: [
      { label: "Beranda", href: "/" },
      { label: "Pilihan Kelas", href: "/classes" },
      { label: "Events", href: "/events" },
      { label: "Informasi Resmi", href: "/informasi" },
    ],
  },
  {
    title: "Tentang SlangTech",
    links: [
      { label: "Keunggulan Kami", href: "/#why-us" },
      { label: "Partner Kami", href: "/#partners" },
      { label: "Cerita Peserta", href: "/#testimonials" },
      { label: "Pertanyaan Umum (FAQ)", href: "/#faq" },
    ],
  },
  {
    title: "Bantuan & Akun",
    links: [
      { label: "Hubungi Kami", href: "/#contact" },
      { label: "Daftar Akun", href: "/register" },
      { label: "Masuk Portal", href: "/login" },
    ],
  },
]

export function Footer() {
  const [email, setEmail] = useState("")
  const [joined, setJoined] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const footerRef = useRef(null)
  const isInView = useInView(footerRef, { once: true, margin: "-100px" })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = email.trim()
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)

    if (!isValidEmail) {
      toast.error("Masukkan alamat email yang valid terlebih dahulu.")
      return
    }

    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      setJoined(true)
      setEmail("")
      toast.success("Terima kasih! Kamu sudah terdaftar di komunitas belajar LKP SlangTech.")
    }, 450)
  }

  return (
    <footer ref={footerRef} id="footer" className="relative bg-brand-green-deep pt-16 pb-8 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.25, 0.4, 0.25, 1] }}
          className="text-center mb-10"
        >
          <h2 className="text-3xl sm:text-4xl md:text-6xl font-black text-white tracking-normal leading-[0.98]">
            <span className="block">SIAP NAIK LEVEL</span>
            <span className="block text-brand-lime mt-1">BERSAMA SLANGTECH?</span>
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="max-w-xl mx-auto mb-12"
        >
          {joined ? (
            <div className="flex items-center justify-center gap-2.5 rounded-xl border border-brand-lime/40 bg-white/10 px-5 py-4 text-sm font-semibold text-brand-lime backdrop-blur-xs">
              <CheckCircle2 className="size-5 shrink-0" />
              <span>Email terdaftar! Kami akan mengirimkan tips belajar bahasa secara berkala.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <label htmlFor="footer-community-email" className="sr-only">
                  Alamat Email
                </label>
                <input
                  id="footer-community-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full bg-white/10 border border-white/25 rounded-lg px-4 py-3 text-white placeholder:text-white/55 font-mono text-sm focus:outline-none focus:border-brand-lime focus:ring-2 focus:ring-brand-lime/30 transition-all duration-200"
                />
              </div>
              <motion.button
                type="submit"
                disabled={isSubmitting}
                className="bg-brand-lime text-brand-ink hover:bg-white px-6 py-3 rounded-lg font-bold text-sm tracking-wide whitespace-nowrap relative overflow-hidden shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <span className="relative z-10">
                  {isSubmitting ? "Mendaftarkan..." : "Gabung Komunitas"}
                </span>
              </motion.button>
            </form>
          )}
          <p className="text-white/80 text-xs sm:text-sm mt-2.5 text-center">
            Gabung komunitas belajar kami. Tanpa spam, hanya tips bahasa dan info kelas terbaru.
          </p>
        </motion.div>

        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-8 py-8 border-t border-white/15"
          variants={containerVariants}
          initial="hidden"
          animate={isInView ? "visible" : "hidden"}
        >
          {footerLinks.map((section) => (
            <motion.div key={section.title} variants={itemVariants}>
              <h3 className="font-bold text-white text-sm mb-3.5">{section.title}</h3>
              <ul className="space-y-2.5">
                {section.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-white/80 hover:text-brand-lime text-sm transition-colors inline-block hover:translate-x-1 duration-200"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </motion.div>

        <div className="flex flex-col md:flex-row justify-between items-center pt-6 border-t border-white/15 gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Image
              src="/images/mylogo.webp"
              alt="LKP SlangTech Logo"
              width={32}
              height={32}
              className="size-8 shrink-0 object-contain rounded-full bg-white/10 p-0.5"
            />
            <span className="text-xl font-black tracking-normal">
              <span className="text-white">LKP Slang</span>
              <span className="text-brand-lime">Tech</span>
            </span>
          </Link>

          <p className="text-white/80 text-xs sm:text-sm">
            &copy; 2026 LKP SlangTech. Hak cipta dilindungi.
          </p>

          <p className="text-white/75 font-mono text-xs sm:text-sm">
            Dibuat untuk pembelajar bahasa
          </p>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap text-[5rem] md:text-[14rem] lg:text-[20rem] font-black text-white/[0.025] pointer-events-none select-none leading-none"
      >
        LKP SlangTech
      </div>
    </footer>
  )
}
