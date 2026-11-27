export const PHOTO_BUCKET = "listing-images";
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // after resizing
export const MAX_PICK_BYTES = 30 * 1024 * 1024; // before resizing

const MAX_SIDE = 1600;

export class PhotoError extends Error {}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

export function looksLikeImage(file: File) {
  return file.type.startsWith("image/") || /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(file.name);
}

// Reads the photo fully, shrinks it to at most 1600px and re-encodes it as
// JPEG, so phone photos upload fast and reliably on mobile data.
// GIFs are left alone to keep their animation.
export async function preparePhoto(file: File): Promise<{ blob: Blob; type: string; ext: string }> {
  let original: Blob;
  try {
    original = new Blob([await file.arrayBuffer()], { type: file.type });
  } catch {
    throw new PhotoError(
      "This photo couldn't be read from your device. If it's stored in the cloud (like Google Photos), download it to your phone first."
    );
  }

  let result = { blob: original, type: file.type, ext: EXT[file.type] ?? "" };

  if (file.type !== "image/gif") {
    try {
      const bitmap = await createImageBitmap(original);
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#fff"; // transparent PNGs get a white background
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(bitmap, 0, 0, w, h);
        const jpeg = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
        const keepOriginal = ACCEPTED_PHOTO_TYPES.includes(file.type) && original.size <= (jpeg?.size ?? Infinity);
        if (jpeg && !keepOriginal) result = { blob: jpeg, type: "image/jpeg", ext: "jpg" };
      }
      bitmap.close();
    } catch {
      // Couldn't decode in the browser; fall back to the original file.
    }
  }

  if (!ACCEPTED_PHOTO_TYPES.includes(result.type)) {
    throw new PhotoError("That photo format isn't supported. Choose a JPG, PNG, GIF or WebP photo.");
  }
  if (result.blob.size > MAX_PHOTO_BYTES) {
    throw new PhotoError("That photo is too large. Photos can be up to 5 MB.");
  }
  return result;
}

export function isNetworkError(message: string) {
  return /failed to fetch|networkerror|load failed|network request failed/i.test(message);
}

// Uploads to Supabase Storage and returns the public URL.
// Retries once if the connection drops mid-upload.
export async function uploadPhoto(file: File): Promise<string> {
  const { supabase } = await import("@/lib/supabase");
  if (!supabase) throw new Error("Supabase isn't connected.");
  const { blob, type, ext } = await preparePhoto(file);
  const path = `${crypto.randomUUID()}.${ext}`;
  const bucket = supabase.storage.from(PHOTO_BUCKET);

  for (let attempt = 1; attempt <= 2; attempt++) {
    const { error } = await bucket.upload(path, blob, {
      contentType: type,
      cacheControl: "31536000",
      upsert: false,
    });
    const msg = error?.message ?? "";
    if (!error || (attempt > 1 && /exists|duplicate/i.test(msg))) {
      return bucket.getPublicUrl(path).data.publicUrl;
    }
    if (isNetworkError(msg) && attempt === 1) {
      await new Promise((r) => setTimeout(r, 1500));
      continue;
    }
    if (isNetworkError(msg)) {
      throw new Error(
        "The connection dropped while sending the photo. Check your signal and try again. If it keeps happening, turn off any ad blocker or Data Saver for this site."
      );
    }
    if (/bucket not found/i.test(msg)) {
      throw new Error(`The "${PHOTO_BUCKET}" storage bucket is missing. Run supabase/setup.sql in Supabase's SQL Editor.`);
    }
    if (/row-level security|unauthorized|403/i.test(msg)) {
      throw new Error("Supabase isn't allowing uploads yet. Run supabase/setup.sql again to add the upload policy.");
    }
    throw new Error(`Supabase said: ${msg}`);
  }
  throw new Error("The photo couldn't be uploaded. Try again.");
}
