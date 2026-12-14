import { getMediaByStoredFilename } from "@/models/media";
import { isStoredFilenameSafe, readMediaFile } from "@/lib/media-storage";

// Public read-only route for images stored in private project storage.
// The filename is opaque and must match a DB record.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;

  if (!filename || !isStoredFilenameSafe(filename)) {
    return new Response("Not found", { status: 404 });
  }

  const media = await getMediaByStoredFilename(filename);
  if (!media) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const file = await readMediaFile(media.storedFilename);
    const body = new Uint8Array(file);

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Content-Length": String(body.byteLength),
        "X-Content-Type-Options": "nosniff",
        // Filenames are opaque UUIDs and change on replace, so long caching is safe.
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
