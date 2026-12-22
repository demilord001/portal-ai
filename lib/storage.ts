import "server-only";
import { del, put } from "@vercel/blob";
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

class VercelBlobStorageProvider implements StorageProvider {
  private getToken(): string {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) {
      throw new Error(
        "File storage is not configured yet. Please add BLOB_READ_WRITE_TOKEN."
      );
    }
    return token;
  }

  async putFile(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
  }): Promise<StoredFileResult> {
    const token = this.getToken();
    const blob = await put(params.key, Buffer.from(params.body), {
      access: "public",
      contentType: params.contentType,
      addRandomSuffix: false,
      token,
    });

    return {
      url: blob.url,
      storageKey: blob.pathname,
    };
  }

  async deleteFiles(keysOrUrls: string[]): Promise<void> {
    const targets = keysOrUrls.map((v) => v.trim()).filter(Boolean);
    if (targets.length === 0 || !isBlobStorageConfigured()) return;

    try {
      const token = this.getToken();
      await del(targets, { token });
    } catch {
      // Best-effort cleanup; never block account or conversation deletion.
    }
  }
}

const defaultProvider: StorageProvider = new VercelBlobStorageProvider();

export function getStorageProvider(): StorageProvider {
  return defaultProvider;
}

export async function putStoredFile(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<StoredFileResult> {
  return defaultProvider.putFile(params);
}

export async function deleteStoredFiles(keysOrUrls: string[]): Promise<void> {
  return defaultProvider.deleteFiles(keysOrUrls);
}
