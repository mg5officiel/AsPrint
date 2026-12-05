import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, BellRing, Check, ChevronRight, Clock3, Download, FileText, LoaderCircle, Printer, RefreshCw, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Status = 'pending' | 'processing' | 'completed' | 'picked_up' | 'cancelled'
type FileItem = { id: string; fileName: string; mimeType: string; size: number; previewUrl: string | null }
type Order = {
  id: string; order_code: string; status: Status; client_first_name: string | null; client_phone: string | null
  color_mode: string; sides: string; paper_size: string; paper_size_other: string | null
  finishing: string; copies: number; note: string | null; expires_at: string; created_at: string; files: FileItem[]
}

const statusLabel: Record<Status, string> = {
  pending: 'En attente', processing: 'En cours', completed: 'Terminée',
  picked_up: 'Retirée', cancelled: 'Annulée'
}
const nextStatuses: Record<Status, Status[]> = {
  pending: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: ['picked_up'],
  picked_up: [],
  cancelled: []
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [shopId, setShopId] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Order | null>(null)
  const [busyId, setBusyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const token = useCallback(async () => {
    if (!supabase) throw new Error('Supabase n’est pas configuré.')
    const { data, error: sessionError } = await supabase.auth.getSession()
    if (sessionError || !data.session?.access_token) throw new Error('Votre session a expiré. Reconnectez-vous.')
    return data.session.access_token
  }, [])

  const loadOrders = useCallback(async (status = filter, term = search) => {
    setLoading(true)
    setError('')
    try {
      const accessToken = await token()
      const params = new URLSearchParams()
      if (status !== 'all') params.set('status', status)
      if (term.trim()) params.set('search', term.trim())
      const response = await fetch(`/api/admin/orders?${params.toString()}`, { headers: { Authorization: `Bearer ${accessToken}` } })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Impossible de charger les commandes.')
      setOrders(payload.orders ?? [])
      setSelected(current => current ? (payload.orders ?? []).find((order: Order) => order.id === current.id) ?? null : null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }, [filter, search, token])

  useEffect(() => { void loadOrders('all', '') }, [loadOrders])

  useEffect(() => {
    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null
    let alive = true
    async function subscribe() {
      if (!supabase) return
      try {
        const accessToken = await token()
        const response = await fetch('/api/admin/shops', { headers: { Authorization: `Bearer ${accessToken}` } })
        const payload = await response.json()
        const firstShop = payload.shops?.[0]
        if (!alive || !response.ok || !firstShop?.id) return
        setShopId(firstShop.id)
        channel = supabase.channel(`asprint-orders-${firstShop.id}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `shop_id=eq.${firstShop.id}` }, event => {
            if (event.eventType === 'INSERT') setToast('Nouvelle commande reçue.')
            void loadOrders()
          })
          .subscribe()
      } catch {
        // The first explicit data load displays authentication and network errors.
      }
    }
    void subscribe()
    return () => {
      alive = false
      if (channel && supabase) void supabase.removeChannel(channel)
    }
  }, [loadOrders, token])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 4500)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const stats = useMemo(() => ({
    total: orders.length,
    pending: orders.filter(order => order.status === 'pending').length,
    processing: orders.filter(order => order.status === 'processing').length,
    completed: orders.filter(order => order.status === 'completed').length
  }), [orders])

  async function updateStatus(order: Order, status: Status) {
    setBusyId(order.id)
    setError('')
    try {
      const accessToken = await token()
      const response = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ id: order.id, status })
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Impossible de modifier le statut.')
      await loadOrders()
      setToast(`Commande ${order.order_code} : ${statusLabel[status]}.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue.')
    } finally {
      setBusyId('')
    }
  }

  function printOrder(order: Order) {
    const filesWithLinks = order.files.filter(file => file.previewUrl)
    if (filesWithLinks.length === 1) {
      window.open(filesWithLinks[0].previewUrl!, '_blank', 'noopener,noreferrer')
      return
    }
    setSelected(order)
    window.setTimeout(() => window.print(), 100)
  }

  return <div className="space-y-5">
    {toast && <div role="status" className="fixed end-5 top-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-800 shadow-lg"><BellRing size={17}/>{toast}</div>}
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-sm text-slate-500">Gestion de votre activité</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Commandes</h1><p className="mt-1 text-sm text-slate-500">Les nouvelles demandes apparaissent automatiquement.</p></div>
      <button onClick={() => void loadOrders()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16}/> Actualiser</button>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[['Commandes affichées',stats.total],['En attente',stats.pending],['En cours',stats.processing],['Terminées',stats.completed]].map(([label,value]) => <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{value}</p></div>)}
    </div>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3"><Search size={16} className="shrink-0 text-slate-400"/><input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => {if(e.key === 'Enter') void loadOrders(filter,search)}} placeholder="Rechercher un code, un client ou un téléphone" className="min-w-0 flex-1 text-sm outline-none"/></label>
        <select value={filter} onChange={e => {setFilter(e.target.value); void loadOrders(e.target.value,search)}} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="all">Tous les statuts</option>{Object.entries(statusLabel).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
      </div>
      {error && <div role="alert" className="m-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17}/>{error}</div>}
      {loading ? <div className="grid min-h-48 place-items-center"><LoaderCircle className="animate-spin text-orange-600" size={26}/></div> : orders.length === 0 ? <div className="grid min-h-48 place-items-center p-8 text-center"><FileText size={26} className="mb-2 text-slate-400"/><p className="text-sm font-semibold text-slate-700">Aucune commande trouvée</p><p className="mt-1 text-xs text-slate-500">Les commandes envoyées par les clients seront listées ici.</p></div> : <div className="divide-y divide-slate-100">
        {orders.map(order => <button key={order.id} onClick={() => setSelected(order)} className="flex w-full flex-wrap items-center gap-3 px-4 py-4 text-start transition hover:bg-slate-50 sm:px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700"><Printer size={18}/></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900">{order.order_code}</span><span className="mt-1 block text-xs text-slate-500">{order.client_first_name || 'Client'} · {order.files.length} fichier(s) · {order.copies} copie(s)</span></span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${order.status === 'pending' ? 'bg-amber-50 text-amber-700' : order.status === 'processing' ? 'bg-blue-50 text-blue-700' : order.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{statusLabel[order.status]}</span>
          <span className="text-xs text-slate-400">{new Date(order.created_at).toLocaleString()}</span><ChevronRight size={16} className="text-slate-400"/>
        </button>)}
      </div>}
    </section>

    {selected && <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/40" onMouseDown={e => {if(e.target === e.currentTarget) setSelected(null)}}>
      <aside className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Détail de commande</p><h2 className="mt-1 text-2xl font-bold text-slate-900">{selected.order_code}</h2><p className="mt-1 text-sm text-slate-500">{new Date(selected.created_at).toLocaleString()}</p></div><button onClick={() => setSelected(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">Fermer</button></div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Info label="Client" value={selected.client_first_name || 'Non renseigné'}/><Info label="Téléphone" value={selected.client_phone || 'Non renseigné'}/><Info label="Copies" value={String(selected.copies)}/><Info label="Couleur" value={selected.color_mode === 'color' ? 'Couleur' : 'Noir et blanc'}/><Info label="Impression" value={selected.sides === 'duplex' ? 'Recto-verso' : 'Recto'}/><Info label="Papier" value={selected.paper_size === 'other' ? selected.paper_size_other || 'Autre' : selected.paper_size}/><Info label="Finition" value={selected.finishing}/><Info label="Expiration" value={new Date(selected.expires_at).toLocaleString()}/>
        </div>
        {selected.note && <div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-500">Instruction</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{selected.note}</p></div>}
        <div className="mt-6"><h3 className="font-semibold text-slate-900">Fichiers à imprimer</h3><div className="mt-3 space-y-2">{selected.files.map(file => <div key={file.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><FileText size={19} className="text-slate-500"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{file.fileName}</p><p className="text-xs text-slate-500">{(file.size / 1048576).toFixed(2)} MB</p></div>{file.previewUrl ? <a href={file.previewUrl} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Télécharger"><Download size={17}/></a> : <span className="text-xs text-rose-600">Lien expiré</span>}</div>)}</div></div>
        <div className="mt-6 flex flex-wrap gap-2"><button onClick={() => printOrder(selected)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"><Printer size={16}/> Ouvrir pour imprimer</button>{nextStatuses[selected.status].map(status => <button key={status} disabled={busyId === selected.id} onClick={() => void updateStatus(selected,status)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 disabled:opacity-50">{busyId === selected.id ? <LoaderCircle size={15} className="animate-spin"/> : <Check size={15}/>} {statusLabel[status]}</button>)}</div>
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-400"><Clock3 size={14}/> Les liens de fichiers expirent après deux minutes. Rechargez la liste pour en générer de nouveaux.</p>
        <p className="mt-2 text-xs text-slate-400">Pour imprimer depuis un mobile, vérifiez que l’appareil et l’imprimante sont sur le même réseau local.</p>
      </aside>
    </div>}
  </div>
}

function Info({label,value}:{label:string;value:string}) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p></div>
}
