import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;


if (!supabaseUrl) {
    throw new Error('Invalid supabaseUrl: Check NEXT_PUBLIC_SUPABASE_URL in your .env.local file.');
}
if (!supabaseAnonKey) {
    throw new Error('Invalid supabaseAnonKey: Check NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.');
}

// This is the public client, used for client-side operations
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// This is the admin client, used for server-side operations requiring elevated privileges
let supabaseAdmin: typeof supabase;

if (supabaseServiceKey) {
    supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });
} else {
    console.warn("Supabase service key not found. Admin operations will fail. Make sure SUPABASE_SERVICE_KEY is set in your environment variables.");
    // Fallback to the public client to avoid crashing the app, though admin actions will likely fail.
    supabaseAdmin = supabase;
}

export { supabaseAdmin };
