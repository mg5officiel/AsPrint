import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Activity, Bell, ClipboardList, Languages, LayoutDashboard, Moon, Printer, Settings, ShieldCheck, Store, Sun } from 'lucide-react'
import Login from './pages/Login'
import AuthCallback from './pages/AuthCallback'
import ClientOrder from './pages/ClientOrder'
import AdminOrders from './pages/AdminOrders'
import { supabase } from './lib/supabase'

type Theme = 'light' | 'dark'
type Accent = 'orange' | 'pink' | 'rose'

function Dashboard() {
  const { t, i18n } = useTranslation()
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('asprint-theme') as Theme) || 'light')
  const [accent, setAccent] = useState<Accent>(() => (localStorage.getItem('asprint-accent') as Accent) || 'orange')
  const [email, setEmail] = useState('')
  const [activeSection, setActiveSection] = useState('dashboard')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.dataset.accent = accent
    document.documentElement.lang = i18n.language
    document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('asprint-theme', theme)
    localStorage.setItem('asprint-accent', accent)
    localStorage.setItem('asprint-language', i18n.language)
  }, [theme, accent, i18n.language])

  useEffect(() => {
    if (!supabase) return
    let alive = true
    void supabase.auth.getUser().then(({ data }) => {
      if (alive) setEmail(data.user?.email ?? '')
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? '')
    })
    return () => {
      alive = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const dark = theme === 'dark'
  const nav = [
    { key: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { key: 'orders', label: t('orders'), icon: ClipboardList },
    { key: 'shop', label: t('shop'), icon: Store },
    { key: 'settings', label: t('settings'), icon: Settings }
  ]

  return <div className={dark ? 'min-h-screen bg-slate-950 text-slate-100' : 'min-h-screen bg-slate-50 text-slate-900'}>
    <div className="flex min-h-screen">
      <aside className={`no-print hidden w-64 shrink-0 flex-col border-e md:flex ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
        <div className="flex h-20 items-center gap-3 border-b border-inherit px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent)] text-white"><Printer size={21}/></span>
          <div><p className="text-lg font-bold">AsPrint</p><p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Print management</p></div>
        </div>
        <nav className="space-y-1 px-4 pt-7">
          {nav.map(({key, label, icon: Icon}) => <button key={key} onClick={() => setActiveSection(key)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${activeSection === key ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={18}/>{label}</button>)}
        </nav>
        <div className="mt-auto p-4"><div className={`rounded-2xl p-4 ${dark ? 'bg-slate-800' : 'bg-slate-50'}`}><div className="mb-2 flex items-center gap-2"><ShieldCheck size={17} className="text-[var(--accent)]"/><span className="text-sm font-semibold">Espace sécurisé</span></div><p className={`text-xs leading-5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Les commandes et documents de votre boutique restent privés.</p></div></div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className={`no-print flex min-h-20 flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-8 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
          <div><p className="text-sm font-semibold">{t('welcome')}</p><p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>AsPrint / {t(activeSection)}</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}><Languages size={16}/><select aria-label={t('language')} value={i18n.language} onChange={e => void i18n.changeLanguage(e.target.value)} className="max-w-28 bg-transparent outline-none"><option value="bm">Bambara</option><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></label>
            <button onClick={() => setAccent(accent === 'orange' ? 'pink' : accent === 'pink' ? 'rose' : 'orange')} title={t('accent')} className={`h-10 rounded-xl border px-3 text-xs font-semibold ${dark ? 'border-slate-700' : 'border-slate-200'}`}><span className="inline-block h-3 w-3 rounded-full" style={{background:'var(--accent)'}}/> <span className="ms-1">{accent}</span></button>
            <button onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? t('light') : t('dark')} className={`grid h-10 w-10 place-items-center rounded-xl border ${dark ? 'border-slate-700' : 'border-slate-200'}`}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
            <button aria-label="Notifications" className={`grid h-10 w-10 place-items-center rounded-xl border ${dark ? 'border-slate-700' : 'border-slate-200'}`}><Bell size={17}/></button>
            <span className={`max-w-40 truncate rounded-xl border px-3 py-2 text-xs ${dark ? 'border-slate-700' : 'border-slate-200'}`}>{email}</span>
          </div>
        </header>
        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          {activeSection === 'orders' ? <AdminOrders /> : <>
          <div className="mb-8"><p className={`mb-2 text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{t('overview')}</p><h1 className="text-2xl font-bold sm:text-3xl">{t('welcome')}</h1><p className={`mt-2 text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{t('preparation')}</p></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[{label:t('todayOrders'),icon:ClipboardList},{label:t('pending'),icon:Activity},{label:t('processing'),icon:Printer},{label:t('completed'),icon:Store}].map(({label,icon:Icon}) => <section key={label} className={`rounded-2xl border p-5 shadow-soft ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}><div className="mb-5 flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]"><Icon size={18}/></span></div><p className="text-3xl font-bold tabular-nums">0</p><p className="mt-1 text-xs text-slate-400">En attente des premières commandes</p></section>)}
          </div>
          <section className={`mt-6 rounded-2xl border shadow-soft ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}><div className="border-b border-inherit px-5 py-4"><h2 className="font-semibold">{t('recentOrders')}</h2><p className="mt-1 text-xs text-slate-500">Suivi des dernières demandes d’impression</p></div><div className="grid min-h-56 place-items-center px-5 py-10 text-center"><div><ClipboardList size={26} className="mx-auto mb-3 text-slate-400"/><p className="text-sm font-semibold">{t('noOrders')}</p><p className="mt-1 text-xs text-slate-500">Les commandes clients apparaîtront dans cet espace.</p></div></div></section>
          </>}
        </div>
      </main>
    </div>
  </div>
}

function ProtectedDashboard() {
  const [checking, setChecking] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  useEffect(() => {
    if (!supabase) { setChecking(false); return }
    let alive = true
    void supabase.auth.getSession().then(({data}) => { if (alive) { setAuthenticated(Boolean(data.session)); setChecking(false) } })
    const {data: listener} = supabase.auth.onAuthStateChange((_event, session) => { setAuthenticated(Boolean(session)); setChecking(false) })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])
  if (checking) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Vérification de la session…</div>
  return authenticated ? <Dashboard/> : <Navigate to="/login" replace/>
}

export default function App() {
  return <Routes>
    <Route path="/b/:shopSlug" element={<ClientOrder/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/auth/callback" element={<AuthCallback/>}/>
    <Route path="/dashboard" element={<ProtectedDashboard/>}/>
    <Route path="/" element={<Navigate to="/dashboard" replace/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}