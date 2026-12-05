import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, LoaderCircle, TriangleAlert } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function completeSignIn() {
      if (!supabase) {
        setError('Supabase n’est pas encore configuré.')
        return
      }
      const { error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError) {
        setError(sessionError.message)
        return
      }
      navigate('/dashboard', { replace: true })
    }
    void completeSignIn()
    return () => { active = false }
  }, [navigate])

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft">
        {error ? <TriangleAlert className="mx-auto mb-4 text-rose-600" size={32} /> : <LoaderCircle className="mx-auto mb-4 animate-spin text-orange-600" size={32} />}
        <h1 className="text-xl font-bold text-slate-900">{error ? 'Connexion impossible' : 'Connexion en cours'}</h1>
        <p className="mt-2 text-sm text-slate-500">{error || 'Vérification de votre session Google…'}</p>
        {error && <Link to="/" className="mt-5 inline-flex text-sm font-semibold text-orange-700">Retour à l’accueil</Link>}
      </section>
    </main>
  )
}