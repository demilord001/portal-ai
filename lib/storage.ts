import "server-only";
import { isBlobStorageConfigured } from "@/lib/env";

export interface StoredFileResult {
  url: string;
  storageKey: string;
}

export interface StorageProvider {
  putFile(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
  }): Promise<StoredFileResult>;
  deleteFiles(keysOrUrls: string[]): Promise<void>;
}

/**
 * Deletes stored files for a list of storage keys or URLs.
 * Full Vercel Blob upload support is wired in Stage 8C; this safely handles
 * deletion when BLOB_READ_WRITE_TOKEN is configured and is a no-op otherwise.
 */
export async function deleteStoredFiles(keysOrUrls: string[]): Promise<void> {
  const targets = keysOrUrls.map((v) => v.trim()).filter(Boolean);
  if (targets.length === 0) return;

  if (!isBlobStorageConfigured()) {
    return;
  }

  try {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) return;
    // Vercel Blob REST delete endpoint works without extra dependencies until 8C adds @vercel/blob.
    await fetch("https://blob.vercel-storage.com/delete", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ urls: targets }),
    });
  } catch {
    // Best-effort cleanup; never block account or conversation deletion on remote blob errors.
  }
}
