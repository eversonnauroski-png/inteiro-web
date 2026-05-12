const { createClient } = window.supabase;

const SUPABASE_URL  = 'https://luuiqomoibhrfpwmsyll.supabase.co';
const SUPABASE_ANON = 'sb_publishable_g-DCa3FZ7gjyjNAe29Jcmw_8sznKd88';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
