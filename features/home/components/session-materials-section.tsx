"use client"

import { useState, type FormEvent } from "react"
import {
  BookOpen,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  Youtube,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { type UserSession } from "@/features/auth/services/firebase-auth"
import {
  addSessionMaterial,
  deleteSessionMaterial,
  type EnrollmentScheduleSession,
  type SessionMaterial,
  type SessionMaterialType,
  uploadSessionMaterialFile,
} from "@/features/enrollments/services/enrollments"

const MAX_MATERIAL_BYTES = 15 * 1024 * 1024

function detectLinkType(rawUrl: string): Exclude<SessionMaterialType, "file"> {
  const lower = rawUrl.toLowerCase()
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "youtube"
  }
  if (lower.includes("drive.google.com") || lower.includes("docs.google.com")) {
    return "drive"
  }
  return "link"
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) {
    return ""
  }
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getMaterialMeta(type: SessionMaterialType) {
  switch (type) {
    case "file":
      return {
        label: "File",
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
        Icon: FileText,
      }
    case "youtube":
      return {
        label: "YouTube",
        badgeClass: "border-red-200 bg-red-50 text-red-700",
        Icon: Youtube,
      }
    case "drive":
      return {
        label: "Google Drive",
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
        Icon: FolderOpen,
      }
    default:
      return {
        label: "Tautan",
        badgeClass: "border-sky-200 bg-sky-50 text-sky-700",
        Icon: Link2,
      }
  }
}

export function SessionMaterialsSection({
  enrollmentId,
  sessionItem,
  isTeacher,
  userSession,
  onMaterialsUpdated,
}: {
  enrollmentId: string
  sessionItem: EnrollmentScheduleSession
  isTeacher?: boolean
  userSession?: UserSession | null
  onMaterialsUpdated?: () => Promise<void>
}) {
  const materials = sessionItem.materials ?? []
  const canManage = Boolean(isTeacher && userSession?.idToken)

  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<"link" | "file">("link")
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const [linkType, setLinkType] = useState<Exclude<SessionMaterialType, "file">>("link")
  const [description, setDescription] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState("")

  const resetForm = () => {
    setTitle("")
    setUrl("")
    setLinkType("link")
    setDescription("")
    setSelectedFile(null)
    setErrorMessage("")
  }

  const handleUrlChange = (value: string) => {
    setUrl(value)
    setLinkType(detectLinkType(value))
  }

  const handleFileChange = (file: File | null) => {
    setErrorMessage("")
    if (!file) {
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_MATERIAL_BYTES) {
      setErrorMessage("Ukuran file materi maksimal 15 MB.")
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ""))
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!userSession?.idToken) {
      setErrorMessage("Sesi login tidak ditemukan. Silakan muat ulang halaman.")
      return
    }

    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setErrorMessage("Judul materi wajib diisi.")
      return
    }

    setErrorMessage("")
    setSubmitting(true)

    try {
      if (activeTab === "file") {
        if (!selectedFile) {
          setErrorMessage("Pilih file materi terlebih dahulu.")
          setSubmitting(false)
          return
        }

        const uploaded = await uploadSessionMaterialFile({
          session: userSession,
          enrollmentId,
          sessionId: sessionItem.id,
          file: selectedFile,
        })

        await addSessionMaterial({
          session: userSession,
          enrollmentId,
          sessionId: sessionItem.id,
          title: cleanTitle,
          type: "file",
          url: uploaded.url,
          description: description.trim() || undefined,
          fileName: uploaded.fileName,
          fileSize: uploaded.size,
          contentType: uploaded.contentType,
        })
      } else {
        const cleanUrl = url.trim()
        if (!cleanUrl) {
          setErrorMessage("Link materi wajib diisi.")
          setSubmitting(false)
          return
        }

        await addSessionMaterial({
          session: userSession,
          enrollmentId,
          sessionId: sessionItem.id,
          title: cleanTitle,
          type: linkType,
          url: cleanUrl,
          description: description.trim() || undefined,
        })
      }

      toast.success("Materi sesi berhasil ditambahkan.")
      resetForm()
      setOpen(false)
      if (onMaterialsUpdated) {
        await onMaterialsUpdated()
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal menambahkan materi sesi."
      setErrorMessage(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (material: SessionMaterial) => {
    if (!userSession?.idToken) {
      return
    }

    setDeletingId(material.id)
    try {
      await deleteSessionMaterial({
        session: userSession,
        enrollmentId,
        sessionId: sessionItem.id,
        materialId: material.id,
      })
      toast.success("Materi berhasil dihapus.")
      if (onMaterialsUpdated) {
        await onMaterialsUpdated()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus materi.")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mt-3 border-t border-border/70 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <BookOpen className="size-3.5 text-primary" aria-hidden="true" />
          <span>Materi Sesi ({materials.length})</span>
        </div>

        {canManage && (
          <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen)
              if (!nextOpen) {
                resetForm()
              }
            }}
          >
            <DialogTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 bg-white text-xs font-bold">
                <Plus className="size-3.5" aria-hidden="true" />
                Tambah Materi
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  Tambah Materi Sesi {sessionItem.sessionNumber || "-"}
                </DialogTitle>
                <DialogDescription>
                  Tambahkan file, link YouTube, Google Drive, atau tautan belajar lainnya untuk{" "}
                  {sessionItem.title || `Sesi ${sessionItem.sessionNumber}`}.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                <Tabs
                  value={activeTab}
                  onValueChange={(value) => {
                    setActiveTab(value as "link" | "file")
                    setErrorMessage("")
                  }}
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="link" className="gap-1.5">
                      <Link2 className="size-3.5" aria-hidden="true" />
                      Link / URL
                    </TabsTrigger>
                    <TabsTrigger value="file" className="gap-1.5">
                      <Upload className="size-3.5" aria-hidden="true" />
                      Upload File
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="link" className="mt-4 space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`material-url-${sessionItem.id}`}>URL Materi</Label>
                      <Input
                        id={`material-url-${sessionItem.id}`}
                        type="url"
                        placeholder="https://youtube.com/... atau https://drive.google.com/..."
                        value={url}
                        onChange={(event) => handleUrlChange(event.target.value)}
                        required={activeTab === "link"}
                        disabled={submitting}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`material-type-${sessionItem.id}`}>Jenis Tautan</Label>
                      <select
                        id={`material-type-${sessionItem.id}`}
                        value={linkType}
                        onChange={(event) =>
                          setLinkType(event.target.value as Exclude<SessionMaterialType, "file">)
                        }
                        disabled={submitting}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/50"
                      >
                        <option value="youtube">YouTube</option>
                        <option value="drive">Google Drive</option>
                        <option value="link">Tautan Umum</option>
                      </select>
                    </div>
                  </TabsContent>

                  <TabsContent value="file" className="mt-4 space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`material-file-${sessionItem.id}`}>
                        Pilih File (PDF, PPT, DOCX, Gambar, Audio, ZIP, maks. 15 MB)
                      </Label>
                      <Input
                        id={`material-file-${sessionItem.id}`}
                        type="file"
                        onChange={(event) =>
                          handleFileChange(event.target.files?.[0] ?? null)
                        }
                        disabled={submitting}
                      />
                      {selectedFile && (
                        <p className="text-xs text-muted-foreground">
                          File terpilih: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                        </p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="space-y-1.5">
                  <Label htmlFor={`material-title-${sessionItem.id}`}>Judul Materi</Label>
                  <Input
                    id={`material-title-${sessionItem.id}`}
                    placeholder="Contoh: Modul Percakapan Dasar Bab 1"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={160}
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`material-desc-${sessionItem.id}`}>
                    Catatan / Deskripsi (Opsional)
                  </Label>
                  <Textarea
                    id={`material-desc-${sessionItem.id}`}
                    placeholder="Petunjuk belajar atau ringkasan singkat untuk siswa"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={2}
                    maxLength={500}
                    disabled={submitting}
                  />
                </div>

                {errorMessage && (
                  <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {errorMessage}
                  </p>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    disabled={submitting}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={submitting} className="gap-1.5">
                    {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {submitting ? "Menyimpan..." : "Simpan Materi"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {materials.length > 0 ? (
        <ul className="mt-2.5 grid gap-2">
          {materials.map((material) => {
            const meta = getMaterialMeta(material.type)
            const Icon = meta.Icon
            const sizeLabel = formatFileSize(material.fileSize)
            const isDeleting = deletingId === material.id

            return (
              <li
                key={material.id}
                className="flex flex-col gap-2 rounded-md border border-border bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={`gap-1 text-[11px] font-bold ${meta.badgeClass}`}>
                      <Icon className="size-3" aria-hidden="true" />
                      {meta.label}
                    </Badge>
                    <span className="truncate text-sm font-bold text-foreground">
                      {material.title}
                    </span>
                  </div>
                  {material.description && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {material.description}
                    </p>
                  )}
                  {(material.fileName || sizeLabel) && (
                    <p className="text-[11px] text-muted-foreground">
                      {[material.fileName, sizeLabel].filter(Boolean).join(" | ")}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={material.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-primary/25 bg-brand-mint/50 px-3 text-xs font-bold text-primary transition hover:bg-brand-mint"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    {material.type === "file" ? "Unduh File" : "Buka Materi"}
                  </a>

                  {canManage && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                      onClick={() => handleDelete(material)}
                      disabled={isDeleting}
                      aria-label={`Hapus materi ${material.title}`}
                    >
                      {isDeleting ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="size-4" aria-hidden="true" />
                      )}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          {canManage
            ? "Belum ada materi. Klik Tambah Materi untuk melampirkan file atau tautan."
            : "Belum ada materi untuk sesi ini."}
        </p>
      )}
    </div>
  )
}
