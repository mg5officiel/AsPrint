import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Activity, Bell, ChevronDown, CircleHelp, ClipboardList, FileText,
  Languages, LayoutDashboard, Moon, Printer, Settings, Sun, Store
} from 'lucide-react'

type Accent = 'orange' | 'pink' | 'rose'
type Theme = 'light' | 'dark'

const navigation = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'orders', icon: ClipboardList },
  { key: 'shop', icon: Store },
  { key: 'settings', icon: Settings }
] as const

function App() {
  const { t, i18n } = useTranslation()
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('asprint-theme') as Theme) || 'light')
  const [accent, setAccent] = useState<Accent>(() => (localStorage.getItem('asprint-accent') as Accent) || 'orange')
  const [active, setActive] = useState('dashboard')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.dataset.accent = accent
    document.documentElement.lang = i18n.language
    document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('asprint-theme', theme)
    localStorage.setItem('asprint-accent', accent)
    localStorage.setItem('asprint-language', i18n.language)
  }, [theme, accent, i18n.language])

  const changeLanguage = (language: string) => { void i18n.changeLanguage(language) }
  const dark = theme === 'dark'

  return (
    <div className={dark ? 'min-h-screen bg-slate-950 text-slate-100' : 'min-h-screen bg-slate-50 text-slate-900'}>
      <div className="flex min-h-screen">
        <aside className={`no-print hidden w-64 shrink-0 flex-col border-e md:flex ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
          <div className="flex h-20 items-center gap-3 border-b border-inherit px-6">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent)] text-white"><Printer size={21} /></div>
            <div><p className="text-lg font-bold tracking-tight">AsPrint</p><p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Print management</p></div>
          </div>
          <div className="px-4 pt-7">
            <p className={`mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{t('overview')}</p>
            <nav className="space-y-1">
              {navigation.map(({ key, icon: Icon }) => (
                <button key={key} onClick={() => setActive(key)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active === key ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'}`}>
                  <Icon size={18} /><span>{t(key)}</span>
                </button>
              ))}
            </nav>
          </div>
          <div className="mt-auto p-4">
            <div className={`rounded-2xl p-4 ${dark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <div className="mb-2 flex items-center gap-2"><CircleHelp size={17} className="text-[var(--accent)]" /><span className="text-sm font-semibold">Besoin d’aide ?</span></div>
              <p className={`text-xs leading-5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Retrouvez ici les outils pour gérer votre activité d’impression.</p>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className={`no-print flex min-h-20 flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-8 ${dark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white'}`}>
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)] md:hidden"><Printer size={20} /></div>
              <div><p className="text-sm font-semibold">{t('welcome')}</p><p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>AsPrint / {t(active)}</p></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}>
                <Languages size={16} /><span className="sr-only">{t('language')}</span>
                <select aria-label={t('language')} value={i18n.language} onChange={e => changeLanguage(e.target.value)} className="max-w-28 bg-transparent outline-none">
                  <option value="bm">Bambara</option><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
                </select>
              </label>
              <button onClick={() => setAccent(accent === 'orange' ? 'pink' : accent === 'pink' ? 'rose' : 'orange')} title={t('accent')} className={`h-10 rounded-xl border px-3 text-xs font-medium ${dark ? 'border-slate-700' : 'border-slate-200'}`}>
                <span className="inline-block h-3 w-3 rounded-full align-middle" style={{ background: 'var(--accent)' }} /> <span className="ms-1 hidden sm:inline">{accent}</span>
              </button>
              <button onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? t('light') : t('dark')} className={`grid h-10 w-10 place-items-center rounded-xl border ${dark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-50'}`}>
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button aria-label="Notifications" className={`relative grid h-10 w-10 place-items-center rounded-xl border ${dark ? 'border-slate-700' : 'border-slate-200'}`}><Bell size={17} /><span className="absolute end-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" /></button>
              <button className={`flex h-10 items-center gap-2 rounded-xl border px-2.5 ${dark ? 'border-slate-700' : 'border-slate-200'}`}><span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--accent)]/15 text-xs font-bold text-[var(--accent)]">A</span><ChevronDown size={14} /></button>
            </div>
          </header>

          <div className="mx-auto max-w-7xl p-5 sm:p-8">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div><p className={`mb-2 text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}> {t('dashboard')} </p><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('welcome')}</h1><p className={`mt-2 text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{t('preparation')}</p></div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Activity size={14} /> Environnement initialisé</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: t('todayOrders'), value: '0', hint: 'Aucune nouvelle commande', icon: ClipboardList },
                { label: t('pending'), value: '0', hint: 'À traiter', icon: FileText },
                { label: t('processing'), value: '0', hint: 'En cours de traitement', icon: Activity },
                { label: t('completed'), value: '0', hint: 'Prêtes à être récupérées', icon: Printer }
              ].map(({ label, value, hint, icon: Icon }) => (
                <section key={label} className={`rounded-2xl border p-5 shadow-soft ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                  <div className="mb-5 flex items-center justify-between"><p className={`text-sm font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]"><Icon size={18} /></span></div>
                  <p className="text-3xl font-bold tabular-nums">{value}</p><p className={`mt-1 text-xs ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{hint}</p>
                </section>
              ))}
            </div>

            <section className={`mt-6 rounded-2xl border shadow-soft ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
              <div className="flex items-center justify-between border-b border-inherit px-5 py-4"><div><h2 className="font-semibold">{t('recentOrders')}</h2><p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Suivi des dernières demandes d’impression</p></div><button onClick={() => setActive('orders')} className="text-sm font-semibold text-[var(--accent)]">{t('orders')}</button></div>
              <div className="grid min-h-56 place-items-center px-5 py-10 text-center"><div><div className={`mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl ${dark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-400'}`}><ClipboardList size={22} /></div><p className="text-sm font-semibold">{t('noOrders')}</p><p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Les commandes envoyées par vos clients apparaîtront ici.</p></div></div>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}

export default App