import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const useFirebaseThirdPartyAuth = import.meta.env.VITE_SUPABASE_FIREBASE_AUTH === '1';

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY trong .env');
  console.error('URL:', supabaseUrl);
  console.error('Key:', supabaseKey ? 'Có' : 'Không có');
}

const clientOptions = {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
};

if (useFirebaseThirdPartyAuth) {
  clientOptions.accessToken = async () => {
    try {
      const { auth } = await import('./firebase.js');
      if (auth?.currentUser?.getIdToken) {
        return await auth.currentUser.getIdToken();
      }
    } catch {
      /* fallback when auth is unavailable */
    }
    return null;
  };
}

export const supabase = createClient(supabaseUrl, supabaseKey, clientOptions);