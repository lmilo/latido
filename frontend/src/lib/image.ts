/** Reduce una foto a JPEG de máximo `maxSide` px. Volver a codificarla en un
 * canvas descarta los metadatos EXIF (ubicación GPS, modelo del teléfono,
 * fecha): al proveedor de IA solo le llega la imagen. */
export async function shrinkPhoto(file: Blob, maxSide = 1280, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas no disponible')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no se pudo codificar'))), 'image/jpeg', quality),
  )
}
