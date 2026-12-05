import type { VercelRequest, VercelResponse } from '@vercel/node'
import { requireUser, requestBody } from '../_lib/admin'

const statuses = ['pending', 'processing', 'completed', 'picked_up', 'cancelled'] as const

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireUser(req, res)
  if (!auth) return
  const { client, user } = auth

  const { data: shop, error: shopError } = await client.from('shops')
    .select('id').eq('owner_id', user.id).order('created_at', { ascending: true }).limit(1).maybeSingle()
  if (shopError) return res.status(500).json({ error: 'Unable to resolve your shop' })
  if (!shop) return res.status(200).json({ orders: [] })

  if (req.method === 'GET') {
    const status = typeof req.query.status === 'string' ? req.query.status : ''
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : ''
    let query = client.from('orders')
      .select('id, order_code, status, client_first_name, client_phone, color_mode, sides, paper_size, paper_size_other, finishing, copies, note, expires_at, created_at, order_items(id, original_filename, mime_type, file_size_bytes, storage_path)')
      .eq('shop_id', shop.id).order('created_at', { ascending: false }).limit(100)

    if (statuses.includes(status as typeof statuses[number])) query = query.eq('status', status)
    if (search) query = query.or(`order_code.ilike.%${search}%,client_first_name.ilike.%${search}%,client_phone.ilike.%${search}%`)

    const { data, error } = await query
    if (error) return res.status(500).json({ error: 'Unable to load orders' })

    const orders = await Promise.all((data ?? []).map(async order => {
      const items = await Promise.all((order.order_items ?? []).map(async item => {
        const { data: signed } = await client.storage.from('asprint-private').createSignedUrl(item.storage_path, 120)
        return { id: item.id, fileName: item.original_filename, mimeType: item.mime_type, size: item.file_size_bytes, previewUrl: signed?.signedUrl ?? null }
      }))
      return { ...order, order_items: undefined, files: items }
    }))
    return res.status(200).json({ orders })
  }

  if (req.method === 'PATCH') {
    const body = requestBody(req)
    if (!body) return res.status(400).json({ error: 'Invalid request body' })
    const id = typeof body.id === 'string' ? body.id : ''
    const status = typeof body.status === 'string' ? body.status : ''
    if (!/^[0-9a-f-]{36}$/i.test(id) || !statuses.includes(status as typeof statuses[number])) {
      return res.status(400).json({ error: 'Invalid order or status' })
    }
    const { data, error } = await client.from('orders').update({ status })
      .eq('id', id).eq('shop_id', shop.id)
      .select('id, order_code, status, updated_at').maybeSingle()
    if (error?.code === 'P0001') return res.status(409).json({ error: 'This status transition is not allowed' })
    if (error) return res.status(500).json({ error: 'Unable to update order status' })
    if (!data) return res.status(404).json({ error: 'Order not found' })
    return res.status(200).json({ order: data })
  }

  res.setHeader('Allow', 'GET, PATCH')
  return res.status(405).json({ error: 'Method not allowed' })
}