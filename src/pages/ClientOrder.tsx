import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, FileText, LoaderCircle, Minus, Plus, UploadCloud, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'

type Shop = {
  id: string
  name: string
  slug: string
  phone: string | null
  address: string | null
  description: string | null
  allowedExtensions: string[]
  maxFileSizeBytes: number
  maxFilesPerOrder: number
  expirationHours: number
  language: string
}
type CreatedOrder = { id: string; code: string; expiresAt: string }
type SelectedFile = { id: string; file: File; uploaded: boolean }

const translations = {
  fr: { title:'Envoyer des documents', subtitle:'Préparez votre commande d’impression depuis votre téléphone ou ordinateur.', files:'Documents', addFiles:'Ajouter des fichiers', copies:'Nombre de copies', color:'Impression', bw:'Noir et blanc', colorMode:'Couleur', sides:'Recto / verso', simplex:'Recto', duplex:'Recto-verso', paper:'Format du papier', finishing:'Finition', none:'Aucune', binding:'Reliure', stapling:'Agrafage', lamination:'Plastification', firstName:'Prénom (facultatif)', phone:'Téléphone (facultatif)', note:'Instruction pour l’imprimeur (facultatif)', send:'Envoyer la commande', sending:'Envoi en cours…', success:'Commande enregistrée', expiry:'Cette commande et ses fichiers seront supprimés après', hours:'heures.', unavailable:'Cette boutique est indisponible.', loadError:'Impossible de charger cette boutique.', fileLimit:'Un ou plusieurs fichiers ne respectent pas les limites autorisées.', retry:'Réessayer l’envoi', remove:'Supprimer', orderCode:'Code de commande', uploadProgress:'Progression des fichiers', select:'Sélectionnez ou déposez vos documents ici', accepted:'Formats autorisés', max:'Taille maximale par fichier', noFiles:'Aucun fichier sélectionné', other:'Autre format', otherPlaceholder:'Précisez le format' },
  en: { title:'Send documents', subtitle:'Prepare your print order from your phone or computer.', files:'Documents', addFiles:'Add files', copies:'Number of copies', color:'Print mode', bw:'Black and white', colorMode:'Color', sides:'Sides', simplex:'Single-sided', duplex:'Double-sided', paper:'Paper size', finishing:'Finishing', none:'None', binding:'Binding', stapling:'Stapling', lamination:'Lamination', firstName:'First name (optional)', phone:'Phone (optional)', note:'Instructions (optional)', send:'Submit order', sending:'Sending…', success:'Order created', expiry:'This order and its files will be deleted after', hours:'hours.', unavailable:'This shop is unavailable.', loadError:'Unable to load this shop.', fileLimit:'One or more files exceed the allowed limits.', retry:'Retry upload', remove:'Remove', orderCode:'Order code', uploadProgress:'File upload progress', select:'Select or drop your documents here', accepted:'Allowed formats', max:'Maximum size per file', noFiles:'No files selected', other:'Other size', otherPlaceholder:'Specify size' },
  bm: { title:'Ka sɛbɛnniw ci', subtitle:'Aw ye aw ka print ɲɛnabɔ ni telefɔni walima ordinatɛri la.', files:'Sɛbɛnniw', addFiles:'Sɛbɛnniw fara', copies:'Copy hakɛ', color:'Print cogo', bw:'Finman ni gwɛman', colorMode:'Jɛman', sides:'Kɔnɔ / kɔfɛ', simplex:'Kɔnɔ dɔrɔn', duplex:'Kɔnɔ ni kɔfɛ', paper:'Kalan hakɛ', finishing:'A laban cogo', none:'Foyi', binding:'Jɔnjɔn', stapling:'Agrafe', lamination:'Plastiki', firstName:'Tɔgɔ (tɛ wajibiy)', phone:'Telefɔni (tɛ wajibiy)', note:'Kuma (tɛ wajibiy)', send:'Ka commande ci', sending:'Bɛ ci…', success:'Commande ma', expiry:'O commande ni a ka sɛbɛnniw bɛ bɔ yen kɔfɛ', hours:'lɛrɛ.', unavailable:'Boutique in tɛ se ka kɛ.', loadError:'Boutique ma se ka lajɛ.', fileLimit:'Sɛbɛn dɔw tɛ sariya kɔnɔ.', retry:'A lajɛ kokura', remove:'Bɔ yen', orderCode:'Commande kode', uploadProgress:'Sɛbɛnniw ci cogo', select:'Aw ye sɛbɛnniw sugandi walima aw ye u digi yan', accepted:'Format minnu bɛ se', max:'Hakɛ tɛ se ka tɛmɛ', noFiles:'Sɛbɛn si ma sugandi', other:'Hakɛ wɛrɛ', otherPlaceholder:'Hakɛ jira' },
  ar: { title:'إرسال المستندات', subtitle:'جهّز طلب الطباعة من هاتفك أو حاسوبك.', files:'المستندات', addFiles:'إضافة ملفات', copies:'عدد النسخ', color:'وضع الطباعة', bw:'أبيض وأسود', colorMode:'ملون', sides:'الوجه', simplex:'وجه واحد', duplex:'الوجهين', paper:'حجم الورق', finishing:'التشطيب', none:'بدون', binding:'تجليد', stapling:'تدبيس', lamination:'تغليف', firstName:'الاسم الأول (اختياري)', phone:'الهاتف (اختياري)', note:'تعليمات (اختياري)', send:'إرسال الطلب', sending:'جارٍ الإرسال…', success:'تم تسجيل الطلب', expiry:'سيتم حذف هذا الطلب وملفاته بعد', hours:'ساعة.', unavailable:'هذا المتجر غير متاح.', loadError:'تعذر تحميل المتجر.', fileLimit:'بعض الملفات تتجاوز الحدود المسموحة.', retry:'إعادة المحاولة', remove:'حذف', orderCode:'رمز الطلب', uploadProgress:'تقدم رفع الملفات', select:'اختر الملفات أو اسحبها إلى هنا', accepted:'الصيغ المسموحة', max:'الحد الأقصى لكل ملف', noFiles:'لم يتم اختيار ملفات', other:'حجم آخر', otherPlaceholder:'حدد الحجم' }
} as const

export default function ClientOrder() {
  const { shopSlug = '' } = useParams()
  const { i18n } = useTranslation()
  const [shop, setShop] = useState<Shop | null>(null)
  const [loadError, setLoadError] = useState('')
  const [files, setFiles] = useState<SelectedFile[]>([])
  const [copies, setCopies] = useState(1)
  const [colorMode, setColorMode] = useState('black_white')
  const [sides, setSides] = useState('simplex')
  const [paperSize, setPaperSize] = useState('A4')
  const [paperOther, setPaperOther] = useState('')
  const [finishing, setFinishing] = useState('none')
  const [firstName, setFirstName] = useState('')
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [order, setOrder] = useState<CreatedOrder | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const language = (['bm','fr','en','ar'].includes(i18n.language) ? i18n.language : 'fr') as keyof typeof translations
  const t = translations[language]
  const direction = language === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    let alive = true
    fetch(`/api/shop?slug=${encodeURIComponent(shopSlug)}`)
      .then(async response => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || t.loadError)
        return payload.shop as Shop
      })
      .then(data => {
        if (!alive) return
        setShop(data)
        void i18n.changeLanguage(data.language)
      })
      .catch(cause => { if (alive) setLoadError(cause instanceof Error ? cause.message : t.loadError) })
    return () => { alive = false }
  }, [shopSlug, i18n, t.loadError])

  function addFiles(incoming: FileList | File[]) {
    if (!shop) return
    const newFiles = Array.from(incoming)
    const allowed = new Set(shop.allowedExtensions.map(ext => ext.toLowerCase()))
    const valid = newFiles.filter(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
      return allowed.has(ext) && file.size > 0 && file.size <= shop.maxFileSizeBytes
    })
    if (valid.length !== newFiles.length) setError(t.fileLimit)
    const remaining = shop.maxFilesPerOrder - files.length
    setFiles(current => [...current, ...valid.slice(0, Math.max(0, remaining)).map(file => ({ id: crypto.randomUUID(), file, uploaded: false }))])
  }

  function removeFile(id: string) {
    if (order) return
    setFiles(current => current.filter(item => item.id !== id))
  }

  async function submitOrder() {
    if (!shop || files.length === 0 || !supabase) {
      setError(files.length === 0 ? t.noFiles : 'Service temporairement indisponible.')
      return
    }
    setBusy(true)
    setError('')
    try {
      let currentOrder = order
      if (!currentOrder) {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ shopId: shop.id, copies, colorMode, sides, paperSize, paperSizeOther: paperOther, finishing, clientFirstName: firstName, clientPhone: phone, note })
        })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || 'Impossible de créer la commande.')
        currentOrder = payload.order as CreatedOrder
        setOrder(currentOrder)
      }

      for (const item of files) {
        if (item.uploaded) continue
        const signResponse = await fetch('/api/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: currentOrder.id, clientFileId: item.id, fileName: item.file.name, mimeType: item.file.type || mimeFallback(item.file.name), fileSize: item.file.size })
        })
        const signed = await signResponse.json()
        if (!signResponse.ok) throw new Error(signed.error || 'Impossible de préparer le fichier.')
        const { error: uploadError } = await supabase.storage.from('asprint-private').uploadToSignedUrl(signed.path, signed.token, item.file)
        if (uploadError) throw uploadError
        setFiles(current => current.map(file => file.id === item.id ? { ...file, uploaded: true } : file))
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue pendant l’envoi.')
    } finally {
      setBusy(false)
    }
  }

  const uploadedCount = files.filter(file => file.uploaded).length
  const percent = files.length ? Math.round(uploadedCount / files.length * 100) : 0

  if (loadError) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center"><AlertCircle className="mx-auto mb-3 text-rose-600" size={32}/><h1 className="text-xl font-bold">AsPrint</h1><p className="mt-2 text-sm text-slate-600">{loadError || t.unavailable}</p></div></main>
  if (!shop) return <main className="grid min-h-screen place-items-center bg-slate-50"><LoaderCircle className="animate-spin text-orange-600" size={30}/></main>

  return <main dir={direction} lang={language} className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:py-12">
    <div className="mx-auto max-w-2xl">
      <header className="mb-6 rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
        <div className="mb-5 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-600"><Printer size={22}/></span><div><p className="text-lg font-bold">AsPrint</p><p className="text-xs text-slate-300">Print order</p></div><select aria-label="Language" value={language} onChange={e => void i18n.changeLanguage(e.target.value)} className="ms-auto rounded-lg border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"><option value="bm">Bambara</option><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></div>
        <h1 className="text-2xl font-bold sm:text-3xl">{shop.name}</h1>
        {shop.description && <p className="mt-2 text-sm text-slate-300">{shop.description}</p>}
        {shop.address && <p className="mt-3 text-xs text-slate-300">{shop.address}</p>}
        <p className="mt-5 text-sm text-slate-300">{t.subtitle}</p>
      </header>

      {order ? <section className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"><div className="flex items-center gap-2 font-semibold"><CheckCircle2 size={20}/>{t.success}</div><p className="mt-2 text-sm">{t.orderCode} : <strong className="text-lg">{order.code}</strong></p><p className="mt-1 text-xs">{t.expiry} {shop.expirationHours} {t.hours}</p><p className="mt-3 text-xs">{t.uploadProgress} : {percent}%</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-200"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{width:`${percent}%`}}/></div></section> : null}

      <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-7">
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{t.files}</h2><span className="text-xs text-slate-500">{files.length}/{shop.maxFilesPerOrder}</span></div>
          <button type="button" disabled={Boolean(order)} onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => {e.preventDefault(); addFiles(e.dataTransfer.files)}} className="flex w-full flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-orange-400 disabled:opacity-60">
            <UploadCloud size={30} className="mb-3 text-orange-600"/><span className="text-sm font-semibold">{t.select}</span><span className="mt-2 text-xs text-slate-500">{t.accepted}: {shop.allowedExtensions.join(', ').toUpperCase()}</span><span className="mt-1 text-xs text-slate-500">{t.max}: {(shop.maxFileSizeBytes / 1048576).toFixed(0)} MB</span>
          </button>
          <input ref={inputRef} type="file" multiple accept={shop.allowedExtensions.map(ext => `.${ext}`).join(',')} className="hidden" onChange={e => {if(e.target.files) addFiles(e.target.files); e.target.value=''}}/>
          <div className="mt-3 space-y-2">
            {files.map(item => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><FileText size={19} className="shrink-0 text-slate-500"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.file.name}</p><p className="text-xs text-slate-500">{(item.file.size / 1048576).toFixed(2)} MB</p></div>{item.uploaded ? <CheckCircle2 size={18} className="text-emerald-600"/> : <button type="button" disabled={Boolean(order)} onClick={() => removeFile(item.id)} aria-label={t.remove} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={16}/></button>}</div>)}
            {files.length === 0 && <p className="py-2 text-center text-xs text-slate-400">{t.noFiles}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">{t.copies}<div className="mt-2 flex h-11 items-center rounded-xl border border-slate-200"><button type="button" disabled={Boolean(order)} onClick={() => setCopies(Math.max(1,copies-1))} className="grid h-full w-11 place-items-center text-slate-600 disabled:opacity-40"><Minus size={16}/></button><input type="number" min="1" max="500" value={copies} disabled={Boolean(order)} onChange={e => setCopies(Math.min(500,Math.max(1,Number(e.target.value)||1)))} className="h-full min-w-0 flex-1 text-center outline-none"/><button type="button" disabled={Boolean(order)} onClick={() => setCopies(Math.min(500,copies+1))} className="grid h-full w-11 place-items-center text-slate-600 disabled:opacity-40"><Plus size={16}/></button></div></label>
          <label className="text-sm font-medium">{t.color}<select disabled={Boolean(order)} value={colorMode} onChange={e => setColorMode(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="black_white">{t.bw}</option><option value="color">{t.colorMode}</option></select></label>
          <label className="text-sm font-medium">{t.sides}<select disabled={Boolean(order)} value={sides} onChange={e => setSides(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="simplex">{t.simplex}</option><option value="duplex">{t.duplex}</option></select></label>
          <label className="text-sm font-medium">{t.paper}<select disabled={Boolean(order)} value={paperSize} onChange={e => setPaperSize(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option>A4</option><option>A3</option><option>A5</option><option value="other">{t.other}</option></select></label>
          {paperSize === 'other' && <label className="text-sm font-medium sm:col-span-2">{t.otherPlaceholder}<input disabled={Boolean(order)} value={paperOther} onChange={e => setPaperOther(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3"/></label>}
          <label className="text-sm font-medium sm:col-span-2">{t.finishing}<select disabled={Boolean(order)} value={finishing} onChange={e => setFinishing(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"><option value="none">{t.none}</option><option value="binding">{t.binding}</option><option value="stapling">{t.stapling}</option><option value="lamination">{t.lamination}</option></select></label>
          <label className="text-sm font-medium">{t.firstName}<input disabled={Boolean(order)} value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={80} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3"/></label>
          <label className="text-sm font-medium">{t.phone}<input disabled={Boolean(order)} value={phone} onChange={e => setPhone(e.target.value)} maxLength={40} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3"/></label>
          <label className="text-sm font-medium sm:col-span-2">{t.note}<textarea disabled={Boolean(order)} value={note} onChange={e => setNote(e.target.value)} maxLength={1000} rows={3} className="mt-2 w-full rounded-xl border border-slate-200 p-3"/></label>
        </div>

        {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={18} className="shrink-0"/>{error}</div>}
        {order && percent === 100 ? <div className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-600">Conservez votre code de commande pour le retrait.</div> : <button type="button" disabled={busy || files.length === 0 || !supabase} onClick={() => void submitOrder()} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50">{busy && <LoaderCircle size={17} className="animate-spin"/>}{order ? t.retry : busy ? t.sending : t.send}</button>}
      </section>
      <footer className="py-6 text-center text-xs text-slate-400">AsPrint · {shop.name}</footer>
    </div>
  </main>
}

function mimeFallback(fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase()
  const mime: Record<string,string> = { pdf:'application/pdf', doc:'application/msword', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', heic:'image/heic' }
  return mime[ext ?? ''] ?? 'application/octet-stream'
}
