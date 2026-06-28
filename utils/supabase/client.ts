import { createBrowserClient } from '@supabase/ssr';

// Strict Self-Check Validation Block
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'FATAL CONFIGURATION ERROR: Supabase environment variables are missing inside the client scope. Please check your .env.local file configuration.'
  );
}

// Export the singleton client instance
export const createClient = () => createBrowserClient(supabaseUrl, supabaseAnonKey);