// A photo made ready to draw on a canvas without holding up the page. Drawing an <img>
// unpacks the whole file on the main thread, which on a phone stops the scroll for a
// moment. This unpacks it in the background, at the size it's needed.
export async function decoded(src: string, width?: number, height?: number): Promise<ImageBitmap | HTMLImageElement> {
  try {
    const file = await fetch(src, { cache: "force-cache" });
    if (!file.ok) throw new Error(String(file.status));
    const blob = await file.blob();
    if (!width || !height) return await createImageBitmap(blob);
    return await createImageBitmap(blob, {
      resizeWidth: Math.max(1, Math.round(width)),
      resizeHeight: Math.max(1, Math.round(height)),
      resizeQuality: "high",
    });
  } catch {
    // An older browser: the plain way still works.
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }
}
