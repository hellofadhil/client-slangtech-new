import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"

import {
  deleteMaterialFromR2ByUrl,
  isValidHttpUrl,
  MaterialApiError,
  normalizeMaterialType,
  patchEnrollmentSessions,
  type SessionMaterial,
  verifyTeacherAccessForEnrollment,
} from "@/lib/session-materials/server"

export const runtime = "nodejs"

type AddMaterialPayload = {
  idToken?: string
  enrollmentId?: string
  sessionId?: string
  title?: string
  type?: string
  url?: string
  description?: string
  fileName?: string
  fileSize?: number
  contentType?: string
}

type DeleteMaterialPayload = {
  idToken?: string
  enrollmentId?: string
  sessionId?: string
  materialId?: string
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as AddMaterialPayload | null

    if (!body) {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 })
    }

    const idToken = String(body.idToken ?? "")
    const enrollmentId = String(body.enrollmentId ?? "").trim()
    const sessionId = String(body.sessionId ?? "").trim()
    const title = String(body.title ?? "").trim()
    const url = String(body.url ?? "").trim()
    const description = String(body.description ?? "").trim()

    if (!sessionId) {
      return NextResponse.json({ error: "Sesi kelas wajib dipilih." }, { status: 400 })
    }

    if (!title || title.length > 160) {
      return NextResponse.json(
        { error: "Judul materi wajib diisi (maksimal 160 karakter)." },
        { status: 400 },
      )
    }

    if (!url || !isValidHttpUrl(url)) {
      return NextResponse.json(
        { error: "URL materi harus berupa tautan http:// atau https:// yang valid." },
        { status: 400 },
      )
    }

    const { teacherUid, teacherName, sessions } = await verifyTeacherAccessForEnrollment(
      idToken,
      enrollmentId,
    )

    const sessionIndex = sessions.findIndex((session) => session.id === sessionId)
    if (sessionIndex === -1) {
      return NextResponse.json({ error: "Sesi kelas tidak ditemukan." }, { status: 404 })
    }

    const now = new Date().toISOString()
    const materialType = normalizeMaterialType(body.type, url)

    const newMaterial: SessionMaterial = {
      id: randomUUID(),
      title,
      type: materialType,
      url,
      ...(description ? { description: description.slice(0, 500) } : {}),
      ...(body.fileName ? { fileName: String(body.fileName).trim() } : {}),
      ...(typeof body.fileSize === "number" && body.fileSize >= 0
        ? { fileSize: body.fileSize }
        : {}),
      ...(body.contentType ? { contentType: String(body.contentType).trim() } : {}),
      createdAt: now,
      createdBy: teacherUid,
      createdByRole: "teacher",
      createdByName: teacherName,
    }

    const updatedSessions = sessions.map((session, index) => {
      if (index !== sessionIndex) {
        return session
      }
      const existingMaterials = Array.isArray(session.materials) ? session.materials : []
      return {
        ...session,
        materials: [...existingMaterials, newMaterial],
      }
    })

    await patchEnrollmentSessions(enrollmentId, updatedSessions, now)

    return NextResponse.json({ ok: true, material: newMaterial })
  } catch (error) {
    if (error instanceof MaterialApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menambahkan materi sesi." },
      { status: 500 },
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as DeleteMaterialPayload | null

    if (!body) {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 })
    }

    const idToken = String(body.idToken ?? "")
    const enrollmentId = String(body.enrollmentId ?? "").trim()
    const sessionId = String(body.sessionId ?? "").trim()
    const materialId = String(body.materialId ?? "").trim()

    if (!sessionId || !materialId) {
      return NextResponse.json({ error: "Data sesi dan materi wajib diisi." }, { status: 400 })
    }

    const { sessions } = await verifyTeacherAccessForEnrollment(idToken, enrollmentId)
    const sessionIndex = sessions.findIndex((session) => session.id === sessionId)

    if (sessionIndex === -1) {
      return NextResponse.json({ error: "Sesi kelas tidak ditemukan." }, { status: 404 })
    }

    const targetSession = sessions[sessionIndex]
    const existingMaterials = Array.isArray(targetSession.materials)
      ? (targetSession.materials as Array<Record<string, unknown>>)
      : []

    const removedMaterial = existingMaterials.find((item) => item?.id === materialId)

    if (!removedMaterial) {
      return NextResponse.json({ error: "Materi tidak ditemukan." }, { status: 404 })
    }

    const remainingMaterials = existingMaterials.filter((item) => item?.id !== materialId)
    const now = new Date().toISOString()

    const updatedSessions = sessions.map((session, index) =>
      index === sessionIndex ? { ...session, materials: remainingMaterials } : session,
    )

    await patchEnrollmentSessions(enrollmentId, updatedSessions, now)

    if (removedMaterial.type === "file" && typeof removedMaterial.url === "string") {
      await deleteMaterialFromR2ByUrl(removedMaterial.url).catch(() => undefined)
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof MaterialApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menghapus materi sesi." },
      { status: 500 },
    )
  }
}
