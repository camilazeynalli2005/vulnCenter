import { createClient } from '@supabase/supabase-js';
import { env } from './env';

const BUCKET = 'avatars';

function client() {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY təyin edilməyib.');
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let bucketReady = false;

async function ensureBucket(supabase: ReturnType<typeof client>): Promise<void> {
  if (bucketReady) return;
  const { data } = await supabase.storage.getBucket(BUCKET);
  if (!data) {
    const { error } = await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: 2 * 1024 * 1024 });
    if (error) throw error;
  }
  bucketReady = true;
}

export async function uploadAvatar(userId: string, bytes: Buffer, contentType: string, extension: string): Promise<string> {
  const supabase = client();
  await ensureBucket(supabase);
  const path = `${userId}/avatar-${Date.now()}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType, upsert: false });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
