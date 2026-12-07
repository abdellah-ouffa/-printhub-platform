import sharp from 'sharp'

const MAX_PIXELS = 60_000_000
const ACCEPTED_FORMATS = ['jpeg', 'png', 'webp'] as const

export type ImageProblem = 'unreadable' | 'too-large'

export async function findImageProblem(data: Buffer): Promise<ImageProblem | null> {
  try {
    const { format, width, height } = await sharp(data).metadata()
    const isAccepted = ACCEPTED_FORMATS.some((accepted) => accepted === format)
    if (!isAccepted || !width || !height) return 'unreadable'
    return width * height > MAX_PIXELS ? 'too-large' : null
  } catch {
    return 'unreadable'
  }
}
