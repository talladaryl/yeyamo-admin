/** Plus grand côté de la photo envoyée. */
export const MAX_EDGE_PIXELS = 2000;
/** Qualité JPEG du réencodage. */
export const JPEG_QUALITY = 0.85;

export type ResizedPhoto = { blob: Blob; width: number; height: number; contentType: "image/jpeg" };

/** Les dimensions après réduction, en gardant le rapport d'origine. */
export function fittedSize(width: number, height: number, maxEdge = MAX_EDGE_PIXELS) {
  const longest = Math.max(width, height);
  if (longest <= maxEdge || longest === 0) return { width, height };
  const ratio = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/**
 * Réduit la photo à {@link MAX_EDGE_PIXELS} et la réencode en JPEG. Le dessin dans
 * un `canvas` ne recopie que les pixels : les métadonnées de l'original, dont la
 * position GPS, ne survivent pas à l'opération.
 */
export async function resizeIdentityPhoto(file: File): Promise<ResizedPhoto> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fittedSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("CANVAS_UNAVAILABLE");
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) throw new Error("ENCODING_FAILED");
    return { blob, width, height, contentType: "image/jpeg" };
  } finally {
    bitmap.close();
  }
}
