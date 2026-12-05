import { useState } from 'react'
import { Printer, ShieldCheck, TriangleAlert } from 'lucide-react'
import { signInWithGoogle } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleGoogleLogin() {
    setBusy(true)
    setError('')
    try {
      await signInWithGoogle()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue.')
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-soft sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-600 text-white"><Printer size={24} /></span>
          <div><p className="text-2xl font-bold tracking-tight text-slate-900">AsPrint</p><p className="text-sm text-slate-500">Gestion des impressions</p></div>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Accéder à votre espace</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Connectez-vous pour gérer votre boutique, suivre les commandes et préparer les impressions.</p>
        {!isSupabaseConfigured && <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Ajoutez les variables Supabase dans votre fichier .env pour activer la connexion.</div>}
        {error && <div role="alert" className="mt-5 flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><TriangleAlert size={18} className="shrink-0" />{error}</div>}
        <button onClick={() => void handleGoogleLogin()} disabled={busy || !isSupabaseConfigured} className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <GoogleMark />}
          Continuer avec Google
        </button>
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={15} /> Connexion sécurisée</div>
      </section>
    </main>
  )
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.16 7.14-17.56Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.84 2.26-8.28 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
}