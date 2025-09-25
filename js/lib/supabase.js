/**
 * @fileoverview Supabase client initializer and auth helpers for browser usage.
 * Uses dynamic import to load `js/config.js` at runtime so the app still runs
 * if the config hasn't been created yet. Also imports the ESM build of
 * `@supabase/supabase-js` directly from a CDN to avoid any bundling.
 *
 * Comments and debug messages are written in English.
 */

let client = null;
let initPromise = null;

/**
 * Initializes the Supabase client once. If `js/config.js` is missing, returns `null`.
 *
 * @returns {Promise<import("https://esm.sh/@supabase/supabase-js@2.46.1").SupabaseClient|null>} The client or null if config is missing.
 */
export async function initSupabase() {
  if (client) return client;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    // Try to import user config at runtime so the app doesn't crash if missing
    let cfg;
    try {
      cfg = await import('../config.js');
    } catch (err) {
      console.warn('[Supabase] Missing js/config.js. Copy js/config.example.js -> js/config.js and set your credentials.');
      return null;
    }

    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.46.1');
    client = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    // Expose for debugging
    window.supabase = client;
    console.log('[Supabase] Client initialized');
    return client;
  })();

  return initPromise;
}

/**
 * Returns an initialized Supabase client or throws if config is missing.
 * @returns {Promise<import("https://esm.sh/@supabase/supabase-js@2.46.1").SupabaseClient>}
 */
export async function getClient() {
  const sb = await initSupabase();
  if (!sb) throw new Error('Supabase is not initialized. Create js/config.js from js/config.example.js');
  return sb;
}

/**
 * Signs up a user with email and password.
 * @param {{ email: string, password: string }} input - Credentials.
 * @returns {Promise<import('https://esm.sh/@supabase/supabase-js@2.46.1').AuthResponse>}
 */
export async function signUp({ email, password }) {
  const sb = await getClient();
  return sb.auth.signUp({ email, password });
}

/**
 * Signs in a user with email and password.
 * @param {{ email: string, password: string }} input - Credentials.
 * @returns {Promise<import('https://esm.sh/@supabase/supabase-js@2.46.1').AuthTokenResponse>}
 */
export async function signIn({ email, password }) {
  const sb = await getClient();
  return sb.auth.signInWithPassword({ email, password });
}

/**
 * Signs out the current user.
 * @returns {Promise<import('https://esm.sh/@supabase/supabase-js@2.46.1').AuthResponse>}
 */
export async function signOut() {
  const sb = await getClient();
  return sb.auth.signOut();
}

/**
 * Gets the current session, if any.
 * @returns {Promise<import('https://esm.sh/@supabase/supabase-js@2.46.1').GetSessionResponse>}
 */
export async function getSession() {
  const sb = await getClient();
  return sb.auth.getSession();
}

/**
 * Subscribes to auth state changes.
 * @param {(payload: { event: string, session: any }) => void} callback - Handler for auth events.
 * @returns {Promise<import('https://esm.sh/@supabase/supabase-js@2.46.1').AuthSubscription>}
 */
export async function onAuthStateChange(callback) {
  const sb = await getClient();
  return sb.auth.onAuthStateChange((event, session) => {
    try {
      callback({ event, session });
    } catch (e) {
      console.warn('[Supabase] Error in onAuthStateChange callback:', e);
    }
  });
}
