import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const mimeByExtension: Record<string, string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword', 'application/octet-stream'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'],
  jpg: ['image/jpeg'], jpeg: ['image/jpeg'], png: ['image/png'], heic: ['image/heic', 'image/heif']
}
function safeString(value: unknown, max: number) { return typeof value === 'string' ? value.trim().slice(0, max) : '' }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!supabaseUrl || !serviceRoleKey) return res.status(500).json({ error: 'Server configuration is incomplete' })
  let body: any
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body }
  catch { return res.status(400).json({ error: 'Invalid request body' }) }

  const orderId = safeString(body?.orderId, 64)
  const clientFileId = safeString(body?.clientFileId, 64)
  const fileName = safeString(body?.fileName, 255)
  const mimeType = safeString(body?.mimeType, 120).toLowerCase()
  const fileSize = Number(body?.fileSize)
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^[0-9a-f-]{36}$/i.test(clientFileId)) return res.status(400).json({ error: 'Invalid order or file identifier' })
  if (!fileName || !Number.isSafeInteger(fileSize) || fileSize < 1) return res.status(400).json({ error: 'Invalid file information' })

  const extension = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (!Object.hasOwn(mimeByExtension, extension) || !mimeByExtension[extension].includes(mimeType)) return res.status(415).json({ error: 'This file type is not supported' })

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: order, error: orderError } = await supabase.from('orders')
    .select('id, shop_id, status, expires_at, shops!inner(is_active, allowed_extensions, max_file_size_bytes, max_files_per_order)')
    .eq('id', orderId).maybeSingle()
  if (orderError) return res.status(500).json({ error: 'Unable to verify order' })
  if (!order || order.status !== 'pending' || new Date(order.expires_at).getTime() <= Date.now()) return res.status(404).json({ error: 'This order is unavailable' })

  const shop = Array.isArray(order.shops) ? order.shops[0] : order.shops
  if (!shop?.is_active) return res.status(404).json({ error: 'This print shop is unavailable' })
  if (!shop.allowed_extensions.includes(extension)) return res.status(415).json({ error: 'This file extension is not allowed by the shop' })
  if (fileSize > shop.max_file_size_bytes) return res.status(413).json({ error: 'This file exceeds the shop size limit' })

  const { data: existingItem, error: existingError } = await supabase.from('order_items')
    .select('id, storage_path, original_filename, file_size_bytes')
    .eq('order_id', orderId).eq('client_file_id', clientFileId).maybeSingle()
  if (existingError) return res.status(500).json({ error: 'Unable to verify file retry' })
  if (existingItem && (existingItem.original_filename !== fileName || Number(existingItem.file_size_bytes) !== fileSize)) return res.status(409).json({ error: 'This file identifier is already associated with another file' })

  if (!existingItem) {
    const { count, error: countError } = await supabase.from('order_items')
      .select('id', { count: 'exact', head: true }).eq('order_id', orderId)
    if (countError) return res.status(500).json({ error: 'Unable to verify order files' })
    if ((count ?? 0) >= shop.max_files_per_order) return res.status(400).json({ error: 'The maximum number of files has been reached' })
  }

  const storagePath = existingItem?.storage_path ?? `${order.shop_id}/${order.id}/${randomUUID()}.${extension}`
  const { data: signedUpload, error: signedError } = await supabase.storage.from('asprint-private')
    .createSignedUploadUrl(storagePath, { upsert: true })
  if (signedError || !signedUpload) return res.status(500).json({ error: 'Unable to prepare secure upload' })

  if (!existingItem) {
    const { error: itemError } = await supabase.from('order_items').insert({
      order_id: order.id, client_file_id: clientFileId, storage_path: storagePath,
      original_filename: fileName, mime_type: mimeType, file_size_bytes: fileSize
    })
    if (itemError) {
      await supabase.storage.from('asprint-private').remove([storagePath])
      return res.status(500).json({ error: 'Unable to register uploaded file' })
    }
  }
  return res.status(200).json({ path: storagePath, token: signedUpload.token, bucket: 'asprint-private' })
}