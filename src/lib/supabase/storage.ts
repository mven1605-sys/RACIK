import type { SupabaseClient } from "@supabase/supabase-js";

export type ImageBucket = "avatars" | "recipe-images";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function getImageFileError(file: File): string | null {
  if (!IMAGE_EXTENSIONS[file.type]) {
    return "Pilih gambar JPG, PNG, atau WebP.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "Ukuran gambar maksimal 5 MB.";
  }

  return null;
}

export async function uploadImage(
  supabase: SupabaseClient,
  bucket: ImageBucket,
  userId: string,
  file: File
): Promise<{ path: string; publicUrl: string }> {
  const fileError = getImageFileError(file);
  if (fileError) throw new Error(fileError);

  const path = `${userId}/${crypto.randomUUID()}.${IMAGE_EXTENSIONS[file.type]}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export function getStoragePathFromPublicUrl(
  publicUrl: string | null,
  bucket: ImageBucket
): string | null {
  if (!publicUrl) return null;

  const marker = `/storage/v1/object/public/${bucket}/`;
  const markerIndex = publicUrl.indexOf(marker);
  if (markerIndex === -1) return null;

  try {
    return decodeURIComponent(publicUrl.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

