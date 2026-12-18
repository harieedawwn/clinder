// Picture state of the editor: the textarea holds text only; `@anh` lines live here and are re-appended on save.
import { joinImages, splitImages, nextFreeNumber } from '../../core/images'

export interface PicDoc { text: string; images: Map<number, string> }

export const splitDoc = (source: string): PicDoc => {
  const { text, images } = splitImages(source)
  return { text, images }
}
export const joinDoc = (d: PicDoc): string => joinImages(d.text, d.images)

/** Compress a picked/pasted file and store it under `n` (lazy chunk). Returns the new map or null on failure. */
export async function addPicture(images: Map<number, string>, n: number, file: Blob): Promise<Map<number, string> | null> {
  try {
    const { compressImage } = await import('../../lib/images')
    return new Map(images).set(n, await compressImage(file))
  } catch {
    return null
  }
}

export const freeNumber = (d: PicDoc): number => nextFreeNumber(d.text, d.images)
