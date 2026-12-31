import { supabase } from '../supabase-client.js';

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getAdminCheck() {
  const session = await getSession();
  if (!session?.user?.id) {
    return { ok: false, reason: 'no-session' };
  }

  const { data, error } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', session.user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, reason: 'error', message: error.message || 'Erreur de vérification.' };
  }

  if (!data) {
    return { ok: false, reason: 'not-admin' };
  }

  return { ok: true, session };
}

export async function requireAdmin() {
  const result = await getAdminCheck();
  if (!result.ok && result.reason !== 'no-session') {
    await signOut();
  }
  return result;
}
