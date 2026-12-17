import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config/env.js';
import { HttpError } from '../middleware/errors.js';

let storageClient: SupabaseClient | undefined;

function getStorageClient(): SupabaseClient {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw new HttpError(
      503,
      'Screenshot storage is not configured.',
      'STORAGE_NOT_CONFIGURED',
    );
  }
  storageClient ??= createClient(
    config.supabaseUrl,
    config.supabaseServiceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  return storageClient;
}

function resolveStorageUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const base = config.supabaseUrl;
  if (!base) {
    throw new HttpError(
      503,
      'Screenshot storage is not configured.',
      'STORAGE_NOT_CONFIGURED',
    );
  }
  const normalizedPath = url.startsWith('/storage/v1/')
    ? url
    : `/storage/v1/${url.replace(/^\/+/, '')}`;
  return new URL(normalizedPath, base).toString();
}

export async function createSignedUpload(storagePath: string): Promise<{
  signedUrl: string;
  token: string;
}> {
  const { data, error } = await getStorageClient()
    .storage
    .from(config.supabaseStorageBucket)
    .createSignedUploadUrl(storagePath, { upsert: false });
  if (error) {
    console.error('Could not create screenshot upload URL', error);
    throw new HttpError(
      502,
      'Could not prepare the screenshot upload.',
      'STORAGE_REQUEST_FAILED',
    );
  }
  return { signedUrl: resolveStorageUrl(data.signedUrl), token: data.token };
}

export async function verifyUploadedObject(
  storagePath: string,
  expectedSize: number,
  expectedContentType: string,
): Promise<boolean> {
  const folder = storagePath.slice(0, storagePath.lastIndexOf('/'));
  const fileName = storagePath.slice(storagePath.lastIndexOf('/') + 1);
  const { data, error } = await getStorageClient()
    .storage
    .from(config.supabaseStorageBucket)
    .list(folder, { search: fileName, limit: 10 });
  if (error) {
    console.error('Could not verify uploaded screenshot', error);
    throw new HttpError(
      502,
      'Could not verify the screenshot upload.',
      'STORAGE_REQUEST_FAILED',
    );
  }
  const object = data.find((item) => item.name === fileName);
  if (!object) return false;
  return (
    Number(object.metadata?.size) === expectedSize &&
    object.metadata?.mimetype === expectedContentType
  );
}

export async function createSignedDownload(storagePath: string): Promise<string> {
  const { data, error } = await getStorageClient()
    .storage
    .from(config.supabaseStorageBucket)
    .createSignedUrl(storagePath, 60);
  if (error) {
    console.error('Could not create screenshot download URL', error);
    throw new HttpError(
      502,
      'Could not prepare the screenshot.',
      'STORAGE_REQUEST_FAILED',
    );
  }
  return resolveStorageUrl(data.signedUrl);
}

export async function removeStoredObject(storagePath: string): Promise<void> {
  const { error } = await getStorageClient()
    .storage
    .from(config.supabaseStorageBucket)
    .remove([storagePath]);
  if (error) {
    console.error('Could not remove screenshot from storage', error);
    throw new HttpError(
      502,
      'Could not remove the screenshot from storage.',
      'STORAGE_REQUEST_FAILED',
    );
  }
}
