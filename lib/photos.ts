import { db } from './db'

export const MAX_PHOTOS = 6
const BUCKET = 'post-photos'

// Redrawing the picture makes it small enough to store and drops hidden details such as where it was taken.
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('Could not read that picture'))), 'image/jpeg', 0.8))
}

export async function upload(files: File[], userId: string): Promise<string[]> {
  const paths: string[] = []
  try {
    for (const file of files) {
      const path = `${userId}/${crypto.randomUUID()}.jpg`
      const { error } = await db!.storage.from(BUCKET).upload(path, await shrink(file), { contentType: 'image/jpeg' })
      if (error) throw error
      paths.push(path)
    }
  } catch (e) {
    await discard(paths)
    throw e
  }
  return paths
}

export async function discard(paths: string[]) {
  if (paths.length) await db!.storage.from(BUCKET).remove(paths)
}

// Photos are private, so each viewing needs a link that expires.
export async function links(paths: string[]): Promise<string[]> {
  const { data } = await db!.storage.from(BUCKET).createSignedUrls(paths, 3600)
  return (data ?? []).flatMap((x) => (x.signedUrl ? [x.signedUrl] : []))
}
