import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export const createClient = async () => {
  const cookieStore = await cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Strict Self-Check Validation Block
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'FATAL CONFIGURATION ERROR: Supabase environment variables are missing inside the server scope. Please check your .env.local file configuration.'
    );
  }

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // The setAll method can be safely ignored if called from a Server Component
          // since Server Components cannot natively modify response headers directly.
        }
      },
    },
  });
};