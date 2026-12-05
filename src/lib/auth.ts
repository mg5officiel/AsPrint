import { supabase } from './supabase'

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase n’est pas configuré.')
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: { access_type: 'offline', prompt: 'consent' }
    }
  })
  if (error) throw error
}

export async function signOut() {
  if (!supabase) throw new Error('Supabase n’est pas configuré.')
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}