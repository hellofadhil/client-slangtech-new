import { createHash, createHmac, createSign, randomUUID } from "node:crypto"

import { normalizeR2PublicUrl } from "@/lib/r2-url"

export type SessionMaterialType = "file" | "youtube" | "drive" | "link"

export type SessionMaterial = {
  id: string
  title: string
  type: SessionMaterialType
  url: string
  description?: string
  fileName?: string
  fileSize?: number
  contentType?: string
  createdAt: string
  createdBy?: string
  createdByRole?: "admin" | "teacher"
  createdByName?: string
}

const MAX_MATERIAL_FILE_SIZE = 15 * 1024 * 1024
const BLOCKED_MATERIAL_EXTENSIONS = new Set([
  "exe",
  "msi",
  "bat",
  "cmd",
  "sh",
  "ps1",
  "js",
  "mjs",
  "cjs",
  "html",
  "htm",
  "svg",
  "php",
  "dll",
])

const R2_REGION = "auto"
const R2_SERVICE = "s3"

type R2Config = {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  publicUrl: string
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } }

type FirestoreDocument = {
  name?: string
  fields?: Record<string, FirestoreValue>
}

type CachedAccessToken = {
  token: string
  expiresAtMs: number
}

let cachedServiceToken: CachedAccessToken | null = null

export class MaterialApiError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

function base64UrlEncode(value: string | Buffer): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

function getFirebaseProjectId(): string {
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()

  if (!projectId) {
    throw new MaterialApiError("Konfigurasi Firebase project belum lengkap.", 500)
  }

  return projectId
}

function getFirebaseApiKey(): string {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim()

  if (!apiKey) {
    throw new MaterialApiError("Konfigurasi Firebase API key belum lengkap.", 500)
  }

  return apiKey
}

function getServiceAccountConfig(): { clientEmail: string; privateKey: string } {
  const clientEmail = process.env.FIREBASE_SERVICE_ACCOUNT_CLIENT_EMAIL?.trim()
  const rawPrivateKey = process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim()

  if (!clientEmail || !rawPrivateKey) {
    throw new MaterialApiError("Konfigurasi Firebase service account belum lengkap.", 500)
  }

  return {
    clientEmail,
    privateKey: rawPrivateKey.replace(/\\n/g, "\n"),
  }
}

async function getFirestoreServiceAccessToken(): Promise<string> {
  if (cachedServiceToken && Date.now() < cachedServiceToken.expiresAtMs - 60_000) {
    return cachedServiceToken.token
  }

  const { clientEmail, privateKey } = getServiceAccountConfig()
  const nowSeconds = Math.floor(Date.now() / 1000)

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  )

  const unsignedJwt = `${header}.${claimSet}`
  const signer = createSign("RSA-SHA256")
  signer.update(unsignedJwt)
  signer.end()
  const signature = base64UrlEncode(signer.sign(privateKey))
  const assertion = `${unsignedJwt}.${signature}`

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  })

  if (!tokenResponse.ok) {
    throw new MaterialApiError("Gagal autentikasi ke layanan database.", 500)
  }

  const tokenData = (await tokenResponse.json().catch(() => null)) as {
    access_token?: string
    expires_in?: number
  } | null

  if (!tokenData?.access_token) {
    throw new MaterialApiError("Token layanan database tidak tersedia.", 500)
  }

  cachedServiceToken = {
    token: tokenData.access_token,
    expiresAtMs: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
  }

  return cachedServiceToken.token
}

export function decodeFirestoreValue(value?: FirestoreValue): unknown {
  if (!value) {
    return undefined
  }
  if ("stringValue" in value) {
    return value.stringValue
  }
  if ("integerValue" in value) {
    return Number(value.integerValue)
  }
  if ("doubleValue" in value) {
    return value.doubleValue
  }
  if ("booleanValue" in value) {
    return value.booleanValue
  }
  if ("nullValue" in value) {
    return null
  }
  if ("timestampValue" in value) {
    return value.timestampValue
  }
  if ("arrayValue" in value) {
    return (value.arrayValue.values ?? []).map((item) => decodeFirestoreValue(item))
  }
  if ("mapValue" in value) {
    return decodeDocumentFields(value.mapValue.fields)
  }
  return undefined
}

export function decodeDocumentFields(
  fields?: Record<string, FirestoreValue>,
): Record<string, unknown> {
  if (!fields) {
    return {}
  }

  return Object.entries(fields).reduce<Record<string, unknown>>((acc, [key, value]) => {
    acc[key] = decodeFirestoreValue(value)
    return acc
  }, {})
}

export function toFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || typeof value === "undefined") {
    return { nullValue: null }
  }
  if (typeof value === "boolean") {
    return { booleanValue: value }
  }
  if (typeof value === "number") {
    if (Number.isInteger(value)) {
      return { integerValue: String(value) }
    }
    return { doubleValue: value }
  }
  if (typeof value === "string") {
    return { stringValue: value }
  }
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value
          .filter((item) => typeof item !== "undefined")
          .map((item) => toFirestoreValue(item)),
      },
    }
  }
  if (typeof value === "object") {
    const mapFields: Record<string, FirestoreValue> = {}
    for (const [key, entryValue] of Object.entries(value as Record<string, unknown>)) {
      if (typeof entryValue !== "undefined") {
        mapFields[key] = toFirestoreValue(entryValue)
      }
    }
    return { mapValue: { fields: mapFields } }
  }

  return { stringValue: String(value) }
}

async function getFirestoreDoc(
  collection: string,
  docId: string,
): Promise<Record<string, unknown> | null> {
  const accessToken = await getFirestoreServiceAccessToken()
  const projectId = getFirebaseProjectId()
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${encodeURIComponent(docId)}`

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  })

  if (response.status === 404) {
    return null
  }

  if (!response.ok) {
    throw new MaterialApiError("Gagal membaca data dari Firestore.", 500)
  }

  const doc = (await response.json().catch(() => null)) as FirestoreDocument | null
  return doc ? decodeDocumentFields(doc.fields) : null
}

export async function patchEnrollmentSessions(
  enrollmentId: string,
  sessions: Record<string, unknown>[],
  updatedAt: string,
): Promise<void> {
  const accessToken = await getFirestoreServiceAccessToken()
  const projectId = getFirebaseProjectId()
  const params = new URLSearchParams()
  params.append("updateMask.fieldPaths", "schedule.sessions")
  params.append("updateMask.fieldPaths", "updatedAt")

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/enrollments/${encodeURIComponent(enrollmentId)}?${params.toString()}`

  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        schedule: toFirestoreValue({ sessions }),
        updatedAt: toFirestoreValue(updatedAt),
      },
    }),
  })

  if (!response.ok) {
    throw new MaterialApiError("Gagal menyimpan perubahan materi sesi.", 500)
  }
}

export async function patchEnrollmentSessionStatus(params: {
  enrollmentId: string
  enrollmentStatus: string
  scheduleStatus: string
  sessions: Record<string, unknown>[]
  updatedAt: string
}): Promise<void> {
  const accessToken = await getFirestoreServiceAccessToken()
  const projectId = getFirebaseProjectId()
  const searchParams = new URLSearchParams()
  searchParams.append("updateMask.fieldPaths", "status")
  searchParams.append("updateMask.fieldPaths", "schedule.status")
  searchParams.append("updateMask.fieldPaths", "schedule.sessions")
  searchParams.append("updateMask.fieldPaths", "updatedAt")

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/enrollments/${encodeURIComponent(params.enrollmentId)}?${searchParams.toString()}`

  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        status: toFirestoreValue(params.enrollmentStatus),
        schedule: toFirestoreValue({
          status: params.scheduleStatus,
          sessions: params.sessions,
        }),
        updatedAt: toFirestoreValue(params.updatedAt),
      },
    }),
  })

  if (!response.ok) {
    throw new MaterialApiError("Gagal menyimpan perubahan status sesi.", 500)
  }
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string
  email: string
  displayName: string
}> {
  if (!idToken.trim()) {
    throw new MaterialApiError("Sesi login tidak ditemukan. Silakan login ulang.", 401)
  }

  const apiKey = getFirebaseApiKey()
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    },
  )

  if (!response.ok) {
    throw new MaterialApiError("Sesi login sudah berakhir. Silakan login ulang.", 401)
  }

  const data = (await response.json().catch(() => null)) as {
    users?: Array<{ localId?: string; email?: string; displayName?: string }>
  } | null
  const user = data?.users?.[0]

  if (!user?.localId) {
    throw new MaterialApiError("Akun tidak valid. Silakan login ulang.", 401)
  }

  return {
    uid: user.localId,
    email: user.email ?? "",
    displayName: user.displayName ?? "",
  }
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.map((item) => asString(item)).filter(Boolean)
}

export function isTeacherAssignedToSession(
  session: Record<string, unknown>,
  teacherUid: string,
  teacherNamesLower: string[],
): boolean {
  const sessionTeacherId = asString(session.teacherId)
  const sessionTeacherName = asString(session.teacherName).toLowerCase()

  if (!sessionTeacherId && !sessionTeacherName) {
    return true
  }

  return Boolean(
    (sessionTeacherId && sessionTeacherId === teacherUid) ||
      (sessionTeacherName && teacherNamesLower.includes(sessionTeacherName)),
  )
}

export async function verifyTeacherAccessForEnrollment(
  idToken: string,
  enrollmentId: string,
): Promise<{
  teacherUid: string
  teacherName: string
  teacherNamesLower: string[]
  enrollmentStatus: string
  schedule: Record<string, unknown> | null
  sessions: Record<string, unknown>[]
}> {
  if (!enrollmentId.trim()) {
    throw new MaterialApiError("ID pendaftaran kelas wajib diisi.", 400)
  }

  const authUser = await verifyFirebaseIdToken(idToken)
  const userDoc = await getFirestoreDoc("users", authUser.uid)

  if (!userDoc || asString(userDoc.role) !== "teacher") {
    throw new MaterialApiError("Hanya guru yang dapat mengelola sesi dari portal ini.", 403)
  }

  const enrollmentDoc = await getFirestoreDoc("enrollments", enrollmentId)

  if (!enrollmentDoc) {
    throw new MaterialApiError("Data kelas tidak ditemukan.", 404)
  }

  const teacherFullName = asString(userDoc.fullName)
  const teacherNickname = asString(userDoc.nickname)
  const teacherNamesLower = [teacherFullName, teacherNickname, authUser.displayName]
    .map((name) => name.toLowerCase())
    .filter(Boolean)

  const assignedTeacherIds = asStringArray(enrollmentDoc.assignedTeacherIds)
  const assignedTeacherNames = asStringArray(enrollmentDoc.assignedTeacherNames).map((name) =>
    name.toLowerCase(),
  )

  const schedule =
    enrollmentDoc.schedule && typeof enrollmentDoc.schedule === "object"
      ? (enrollmentDoc.schedule as Record<string, unknown>)
      : null
  const rawSessions = Array.isArray(schedule?.sessions)
    ? (schedule.sessions.filter(
        (item): item is Record<string, unknown> => Boolean(item) && typeof item === "object",
      ) as Record<string, unknown>[])
    : []

  const isAssignedByEnrollment =
    assignedTeacherIds.includes(authUser.uid) ||
    assignedTeacherNames.some((name) => teacherNamesLower.includes(name))

  const isAssignedBySession = rawSessions.some((session) => {
    const sessionTeacherId = asString(session.teacherId)
    const sessionTeacherName = asString(session.teacherName).toLowerCase()
    return Boolean(
      (sessionTeacherId && sessionTeacherId === authUser.uid) ||
        (sessionTeacherName && teacherNamesLower.includes(sessionTeacherName)),
    )
  })

  if (!isAssignedByEnrollment && !isAssignedBySession) {
    throw new MaterialApiError("Anda tidak ditugaskan sebagai pengajar pada kelas ini.", 403)
  }

  return {
    teacherUid: authUser.uid,
    teacherName: teacherFullName || teacherNickname || authUser.displayName || authUser.email || "Guru",
    teacherNamesLower,
    enrollmentStatus: asString(enrollmentDoc.status) || "confirmed",
    schedule,
    sessions: rawSessions,
  }
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

export function normalizeMaterialType(value: unknown, url?: string): SessionMaterialType {
  if (value === "file" || value === "youtube" || value === "drive" || value === "link") {
    return value
  }
  if (url) {
    const lower = url.toLowerCase()
    if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
      return "youtube"
    }
    if (lower.includes("drive.google.com") || lower.includes("docs.google.com")) {
      return "drive"
    }
  }
  return "link"
}

function getR2Config(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()
  const bucketName = process.env.R2_BUCKET_NAME?.trim()
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
    throw new MaterialApiError("Konfigurasi penyimpanan R2 belum lengkap.", 500)
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl: publicUrl.replace(/\/+$/g, ""),
  }
}

function hashHex(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex")
}

function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac("sha256", key).update(value).digest()
}

function hmacHex(key: Buffer | string, value: string): string {
  return createHmac("sha256", key).update(value).digest("hex")
}

function getSigningKey(secretAccessKey: string, dateStamp: string): Buffer {
  const dateKey = hmac(`AWS4${secretAccessKey}`, dateStamp)
  const regionKey = hmac(dateKey, R2_REGION)
  const serviceKey = hmac(regionKey, R2_SERVICE)
  return hmac(serviceKey, "aws4_request")
}

function getAmzDates(date = new Date()): { amzDate: string; dateStamp: string } {
  const isoDate = date.toISOString()
  const dateStamp = isoDate.slice(0, 10).replace(/-/g, "")
  const amzDate = `${dateStamp}T${isoDate.slice(11, 19).replace(/:/g, "")}Z`
  return { amzDate, dateStamp }
}

function encodePathSegment(segment: string): string {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  )
}

function encodeObjectKey(key: string): string {
  return key.split("/").map(encodePathSegment).join("/")
}

function sanitizePathPart(value: string, fallback: string): string {
  const sanitized = value
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return sanitized || fallback
}

function createR2AuthorizationHeader(params: {
  method: "PUT" | "DELETE"
  accessKeyId: string
  secretAccessKey: string
  dateStamp: string
  amzDate: string
  host: string
  canonicalUri: string
  contentType?: string
  payloadHash: string
}): string {
  const credentialScope = `${params.dateStamp}/${R2_REGION}/${R2_SERVICE}/aws4_request`
  const headerEntries: Array<[string, string]> = [
    ...(params.contentType ? ([["content-type", params.contentType]] as Array<[string, string]>) : []),
    ["host", params.host],
    ["x-amz-content-sha256", params.payloadHash],
    ["x-amz-date", params.amzDate],
  ]

  const signedHeaders = headerEntries.map(([name]) => name).join(";")
  const canonicalHeaders = `${headerEntries.map(([name, val]) => `${name}:${val}`).join("\n")}\n`

  const canonicalRequest = [
    params.method,
    params.canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join("\n")

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    params.amzDate,
    credentialScope,
    hashHex(canonicalRequest),
  ].join("\n")

  const signature = hmacHex(getSigningKey(params.secretAccessKey, params.dateStamp), stringToSign)
  return `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
}

export async function uploadMaterialFileToR2(params: {
  file: File
  teacherUid: string
  enrollmentId: string
}): Promise<{
  url: string
  key: string
  fileName: string
  contentType: string
  size: number
}> {
  const { file, teacherUid, enrollmentId } = params

  if (!file || file.size === 0) {
    throw new MaterialApiError("File materi wajib dipilih.", 400)
  }

  if (file.size > MAX_MATERIAL_FILE_SIZE) {
    throw new MaterialApiError("Ukuran file materi maksimal 15 MB.", 400)
  }

  const extension = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase() ?? ""
    : ""

  if (extension && BLOCKED_MATERIAL_EXTENSIONS.has(extension)) {
    throw new MaterialApiError("Format file ini tidak diizinkan demi keamanan.", 400)
  }

  const config = getR2Config()
  const fileBuffer = Buffer.from(await file.arrayBuffer())
  const contentType = file.type || "application/octet-stream"
  const safeTeacher = sanitizePathPart(teacherUid, "teacher")
  const safeEnrollment = sanitizePathPart(enrollmentId, "enrollment")
  const safeName = sanitizePathPart(file.name, "materi")
  const objectKey = `session-materials/${safeTeacher}/${safeEnrollment}/${Date.now()}-${randomUUID()}-${safeName}`

  const { amzDate, dateStamp } = getAmzDates()
  const host = `${config.accountId}.r2.cloudflarestorage.com`
  const canonicalUri = `/${encodePathSegment(config.bucketName)}/${encodeObjectKey(objectKey)}`
  const payloadHash = hashHex(fileBuffer)

  const authorization = createR2AuthorizationHeader({
    method: "PUT",
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    dateStamp,
    amzDate,
    host,
    canonicalUri,
    contentType,
    payloadHash,
  })

  const response = await fetch(`https://${host}${canonicalUri}`, {
    method: "PUT",
    headers: {
      Authorization: authorization,
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
    },
    body: new Uint8Array(fileBuffer),
  })

  if (!response.ok) {
    throw new MaterialApiError("Upload file materi ke penyimpanan belum berhasil.", 500)
  }

  const url = `${config.publicUrl}/${encodeObjectKey(objectKey)}`

  return {
    url,
    key: objectKey,
    fileName: file.name,
    contentType,
    size: fileBuffer.byteLength,
  }
}

export async function deleteMaterialFromR2ByUrl(url: string): Promise<void> {
  const config = getR2Config()
  const publicParsed = new URL(config.publicUrl)
  const fileParsed = new URL(normalizeR2PublicUrl(url))

  if (fileParsed.origin !== publicParsed.origin) {
    return
  }

  const publicPath = publicParsed.pathname.replace(/\/+$/g, "")
  const keyPath = publicPath ? fileParsed.pathname.slice(publicPath.length) : fileParsed.pathname
  const objectKey = decodeURIComponent(keyPath.replace(/^\/+/g, ""))

  if (!objectKey) {
    return
  }

  const { amzDate, dateStamp } = getAmzDates()
  const host = `${config.accountId}.r2.cloudflarestorage.com`
  const canonicalUri = `/${encodePathSegment(config.bucketName)}/${encodeObjectKey(objectKey)}`
  const payloadHash = hashHex("")

  const authorization = createR2AuthorizationHeader({
    method: "DELETE",
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    dateStamp,
    amzDate,
    host,
    canonicalUri,
    payloadHash,
  })

  await fetch(`https://${host}${canonicalUri}`, {
    method: "DELETE",
    headers: {
      Authorization: authorization,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
    },
  })
}
