"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useLenis } from "lenis/react"
import { CalendarClock, GraduationCap, LayoutDashboard, LogOut, Menu, X } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { clearSession, getStoredSession, getUserProfile, type UserProfile, type UserSession } from "@/features/auth/services/firebase-auth"

export function Navigation() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [session, setSession] = useState<UserSession | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  const lenis = useLenis()
  const useSolidNav = scrolled || pathname !== "/"
  const isTeacher = profile?.role === "teacher"

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const syncSession = () => {
      const currentSession = getStoredSession()
      setSession(currentSession)
      if (currentSession) {
        getUserProfile(currentSession).then(setProfile).catch(() => null)
      } else {
        setProfile(null)
      }
    }

    syncSession()

    window.addEventListener("storage", syncSession)
    return () => window.removeEventListener("storage", syncSession)
  }, [])

  const scrollToSection = (id: string) => {
    if (id.startsWith("/")) {
      router.push(id)
      setMobileMenuOpen(false)
      return
    }

    const element = document.querySelector(id) as HTMLElement | null
    if (element && pathname === "/") {
      if (lenis) {
        lenis.scrollTo(element, { offset: -96 })
      } else {
        element.scrollIntoView({ behavior: "smooth" })
      }
    } else {
      router.push(`/${id}`)
    }
    setMobileMenuOpen(false)
  }

  const navLinks = [
    { label: "Beranda", href: "#hero" },
    { label: "Tentang Kami", href: "#why-us" },
    { label: "Pilihan Kelas", href: "/classes" },
    { label: "Events", href: "/events" },
    { label: "Informasi", href: "/informasi" },
    { label: "Kontak", href: "#contact" },
  ]

  const handleLogout = () => {
    clearSession()
    setSession(null)
    setProfile(null)
    setMobileMenuOpen(false)
    router.push("/login")
  }

  const isLoggedIn = Boolean(session)

  return (
    <motion.nav
      aria-label="Navigasi Utama"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 22 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        useSolidNav ? "bg-brand-green-deep/95 backdrop-blur-md border-b border-white/10 shadow-sm" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg">
          <Image
            src="/images/mylogo.webp"
            alt="LKP SlangTech Logo"
            width={38}
            height={38}
            className="size-9 shrink-0 object-contain rounded-full"
            priority
          />
          <motion.span
            className="text-2xl font-black tracking-normal"
            whileHover={{ scale: 1.03 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
          >
            <span className={useSolidNav ? "text-white" : "text-brand-ink"}>LKP Slang</span>
            <span className={useSolidNav ? "text-brand-lime" : "text-brand-green-deep"}>Tech</span>
          </motion.span>
        </Link>

        <div className="hidden md:flex items-center gap-7">
          {navLinks.map((item, i) => {
            const isActiveRoute = item.href.startsWith("/") && pathname === item.href
            return (
              <motion.button
                key={item.label}
                type="button"
                onClick={() => scrollToSection(item.href)}
                className={`text-sm font-semibold tracking-wide transition-colors relative py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded ${
                  useSolidNav
                    ? isActiveRoute
                      ? "text-brand-lime"
                      : "text-white/85 hover:text-brand-lime"
                    : "text-foreground/80 hover:text-primary"
                }`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06, duration: 0.35, ease: [0.25, 0.4, 0.25, 1] }}
              >
                {item.label}
                <span
                  className={`absolute -bottom-0.5 left-0 h-0.5 w-full origin-left transition-transform duration-300 ${
                    useSolidNav ? "bg-brand-lime" : "bg-primary"
                  } ${isActiveRoute ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
                />
              </motion.button>
            )
          })}
        </div>

        {isLoggedIn ? (
          <div className="hidden md:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-brand-green-strong cursor-pointer"
                >
                  {isTeacher ? <GraduationCap className="size-4" /> : <LayoutDashboard className="size-4" />}
                  {isTeacher ? "Portal Guru" : "Dashboard"}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link href="/home" className="cursor-pointer">
                    {isTeacher ? <CalendarClock className="size-4" /> : <LayoutDashboard className="size-4" />}
                    {isTeacher ? "Jadwal Mengajar" : "Dashboard"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} variant="destructive" className="cursor-pointer">
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <Link href="/register" className="hidden md:block">
            <motion.span
              className={`relative block overflow-hidden rounded-full px-6 py-2.5 text-sm font-bold tracking-wide shadow-sm transition-colors ${
                useSolidNav
                  ? "bg-brand-lime text-brand-ink hover:bg-white"
                  : "bg-primary text-primary-foreground hover:bg-brand-green-strong"
              }`}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <span className="relative z-10">Daftar Sekarang</span>
            </motion.span>
          </Link>
        )}

        <motion.button
          type="button"
          aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={mobileMenuOpen}
          className="md:hidden p-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          whileTap={{ scale: 0.92 }}
        >
          <AnimatePresence mode="wait">
            {mobileMenuOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <X className={useSolidNav ? "text-white" : "text-brand-ink"} />
              </motion.div>
            ) : (
              <motion.div
                key="menu"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Menu className={useSolidNav ? "text-white" : "text-brand-ink"} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
            className="md:hidden bg-brand-green-deep/98 backdrop-blur-md border-t border-white/10 overflow-hidden shadow-xl"
          >
            <div className="px-6 py-5 space-y-2">
              {navLinks.map((item, i) => (
                <motion.button
                  key={item.label}
                  type="button"
                  onClick={() => scrollToSection(item.href)}
                  className="block w-full text-left text-white/90 hover:text-brand-lime text-base font-semibold py-2.5 px-2 rounded-lg hover:bg-white/5 transition-colors"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  {item.label}
                </motion.button>
              ))}
              {isLoggedIn ? (
                <motion.div
                  className="space-y-2.5 pt-3 border-t border-white/10"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Link
                    href="/home"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-lime px-6 py-3 text-sm font-bold text-brand-ink"
                  >
                    {isTeacher ? <GraduationCap className="size-4" /> : <LayoutDashboard className="size-4" />}
                    {isTeacher ? "Portal Guru (Jadwal)" : "Dashboard"}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-bold text-white/90 transition hover:bg-white/10"
                  >
                    <LogOut className="size-4" />
                    Logout
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  className="pt-3 border-t border-white/10"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full bg-brand-lime text-brand-ink px-6 py-3 rounded-full font-bold text-sm tracking-wide text-center shadow-sm"
                  >
                    Daftar Sekarang
                  </Link>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}
