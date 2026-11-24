import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

const SUPABASE_URL = "https://aaeerclxtpcccttoowvv.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFhZWVyY2x4dHBjY2N0dG9vd3Z2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3MDQ2MTIsImV4cCI6MjA4ODI4MDYxMn0.gt_-BARXByz5BX0aNU8PD3NXKpbcCr7QKq1L_jrfX38";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
  }
});
