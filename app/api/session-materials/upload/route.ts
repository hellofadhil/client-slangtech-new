import { NextResponse } from "next/server"

import {
  MaterialApiError,
  uploadMaterialFileToR2,
  verifyTeacherAccessForEnrollment,
} from "@/lib/session-materials/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get("file")
    const idToken = String(formData.get("idToken") ?? "")
    const enrollmentId = String(formData.get("enrollmentId") ?? "")
    const sessionId = String(formData.get("sessionId") ?? "")

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File materi wajib dipilih." }, { status: 400 })
    }

    if (!sessionId.trim()) {
      return NextResponse.json({ error: "Sesi kelas tidak valid." }, { status: 400 })
    }

    const { teacherUid, sessions } = await verifyTeacherAccessForEnrollment(idToken, enrollmentId)
    const targetSession = sessions.find((session) => session.id === sessionId)

    if (!targetSession) {
      return NextResponse.json({ error: "Sesi kelas tidak ditemukan." }, { status: 404 })
    }

    const uploaded = await uploadMaterialFileToR2({
      file,
      teacherUid,
      enrollmentId,
    })

    return NextResponse.json(uploaded)
  } catch (error) {
    if (error instanceof MaterialApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload file materi gagal." },
      { status: 500 },
    )
  }
}
