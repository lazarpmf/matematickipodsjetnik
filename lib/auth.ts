

import { supabase } from './supabaseClient';
import type { UserRole } from './types';

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  try {
    const { data } = await supabase.auth.getUser();
    if (data.user) return data.user;
  } catch {
    // A stuck browser lock should not hide a session that is already saved.
  }
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function isAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', 'admin')
    .maybeSingle();

  if (error || data?.role !== 'admin') return false;
  return true;
}

export function loginErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (/invalid login credentials/i.test(message)) {
    return 'Pogrešan email ili lozinka.';
  }
  if (/lock/i.test(message)) {
    return 'Prijava je zapela. Osvježi stranicu i pokušaj ponovo.';
  }
  return message || 'Prijava nije uspjela.';
}

export async function changePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
}
