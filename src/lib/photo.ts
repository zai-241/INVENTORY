/** Shrinks a photo to a small JPEG. A phone photo is several megabytes, and a list of them would load slowly. */
async function shrink(file: File, size: number) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff"; // JPEG has no see-through parts
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas;
}

export async function photoBlob(file: File): Promise<Blob> {
  const canvas = await shrink(file, 800);
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("empty photo"))), "image/jpeg", 0.85));
}

/** Smaller still, because a browser only keeps about 5 MB for the whole shop. */
export const photoText = async (file: File) => (await shrink(file, 200)).toDataURL("image/jpeg", 0.75);
