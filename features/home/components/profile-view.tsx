import { useEffect, useState, type ReactNode } from "react"
import { Edit3, UserRound } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ProfileForm } from "@/features/auth/components/profile-form"
import {
  getUserProfile,
  isProfileComplete,
  saveUserProfile,
  type UserProfile,
  type UserProfileInput,
  type UserSession,
} from "@/features/auth/services/firebase-auth"
import { cn } from "@/lib/utils"
import { createProfileInput } from "./dashboard-meta"

export function ProfileView({
  profile,
  session,
  onProfileUpdated,
  refreshButton,
}: {
  profile: UserProfile | null
  session: UserSession | null
  onProfileUpdated: (profile: UserProfile) => void
  refreshButton: ReactNode
}) {
  const [isEditing, setIsEditing] = useState(!isProfileComplete(profile))
  const [draftProfile, setDraftProfile] = useState<UserProfileInput>(() => createProfileInput(profile, session))
  const [errorMessage, setErrorMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const profileItems = [
    { label: "Status Akun", value: profile?.role === "teacher" ? "Guru / Pengajar" : "Siswa (Learner)" },
    { label: "Nama Lengkap", value: profile?.fullName || session?.displayName || "-" },
    { label: "Nama Panggilan", value: profile?.nickname || "-" },
    { label: "Email", value: profile?.email || session?.email || "-" },
    { label: "Nomor Telepon", value: profile?.phoneNumber || "-" },
    { label: "Tanggal Lahir", value: profile?.birthDate || "-" },
    { label: "Tempat Lahir", value: profile?.birthPlace || "-" },
    { label: "Pendidikan Terakhir", value: profile?.lastEducation || "-" },
    { label: "Alamat KTP", value: profile?.ktpAddress || "-", wide: true },
    { label: "Alamat Domisili", value: profile?.domicileAddress || "-", wide: true },
  ]

  useEffect(() => {
    setDraftProfile(createProfileInput(profile, session))
    setIsEditing(!isProfileComplete(profile))
  }, [profile, session])

  const updateDraftProfile = <Field extends keyof UserProfileInput>(
    field: Field,
    value: UserProfileInput[Field],
  ) => {
    setDraftProfile((currentProfile) => ({
      ...currentProfile,
      [field]: value,
    }))
  }

  const handleSubmit = async (profileInput: UserProfileInput) => {
    if (!session) {
      setErrorMessage("Sesi login tidak ditemukan.")
      return
    }

    setErrorMessage("")
    setIsSubmitting(true)

    try {
      await saveUserProfile(session, profileInput)
      const updatedProfile =
        (await getUserProfile(session).catch(() => null)) ??
        ({
          ...profileInput,
          uid: profile?.uid || session.uid,
          role: profile?.role || "student",
          status: profile?.status || "active",
          createdBy: profile?.createdBy,
          username: profile?.username,
          authProvider: profile?.authProvider || session.provider,
          profileCompleted: true,
          isProfileComplete: true,
          createdAt: profile?.createdAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } satisfies UserProfile)

      onProfileUpdated(updatedProfile)
      setDraftProfile(profileInput)
      setIsEditing(false)
      toast.success("Data profil berhasil disimpan")
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Profil belum berhasil disimpan."
      setErrorMessage(errMsg)
      toast.error(errMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isEditing) {
    return (
      <section className="rounded-lg border border-border bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-normal text-foreground sm:text-3xl">
              Edit Profil
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Lengkapi atau perbarui data profil kamu.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {refreshButton}
            {isProfileComplete(profile) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setErrorMessage("")
                  setDraftProfile(createProfileInput(profile, session))
                  setIsEditing(false)
                }}
              >
                Batal
              </Button>
            )}
          </div>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {errorMessage}
          </div>
        )}

        <ProfileForm
          value={draftProfile}
          isSubmitting={isSubmitting}
          submitLabel="Simpan Profil"
          onChange={updateDraftProfile}
          onSubmit={handleSubmit}
        />
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-border bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-brand-mint text-primary">
            <UserRound className="size-6" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-normal text-foreground">
              {profile?.fullName || session?.displayName || "Profile"}
            </h2>
            {profile?.nickname && (
              <p className="mt-1 text-sm font-bold text-primary">{profile.nickname}</p>
            )}
            <p className="mt-1 text-sm text-muted-foreground">{profile?.email || session?.email}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {refreshButton}
          <Button
            type="button"
            className="shrink-0"
            onClick={() => {
              setErrorMessage("")
              setDraftProfile(createProfileInput(profile, session))
              setIsEditing(true)
            }}
          >
            <Edit3 className="size-4" />
            Edit Profil
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {profileItems.map((item) => (
          <div
            key={item.label}
            className={cn(
              "rounded-lg border border-border bg-brand-surface p-4",
              item.wide && "sm:col-span-2",
            )}
          >
            <p className="text-sm font-bold text-muted-foreground">{item.label}</p>
            <p className="mt-1 whitespace-pre-line text-sm leading-6 text-foreground">{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
