import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const colors = ['color', 'black_white']
const sides = ['simplex', 'duplex']
const papers = ['A4', 'A3', 'A5', 'other']
const finishings = ['none', 'binding', 'stapling', 'lamination']

function stringValue(value: unknown, max = 100) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!supabaseUrl || !serviceRoleKey) return res.status(500).json({ error: 'Server configuration is incomplete' })

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const shopId = stringValue(body?.shopId, 64)
  const copies = Number(body?.copies ?? 1)
  const colorMode = stringValue(body?.colorMode, 20)
  const printSides = stringValue(body?.sides, 20)
  const paperSize = stringValue(body?.paperSize, 20)
  const finishing = stringValue(body?.finishing, 20)
  const firstName = stringValue(body?.clientFirstName, 80)
  const phone = stringValue(body?.clientPhone, 40)
  const note = stringValue(body?.note, 1000)
  const paperOther = stringValue(body?.paperSizeOther, 40)

  if (!/^[0-9a-f-]{36}$/i.test(shopId)) return res.status(400).json({ error: 'Invalid shop' })
  if (!Number.isInteger(copies) || copies < 1 || copies > 500) return res.status(400).json({ error: 'Copies must be between 1 and 500' })
  if (!colors.includes(colorMode) || !sides.includes(printSides) || !papers.includes(paperSize) || !finishings.includes(finishing)) {
    return res.status(400).json({ error: 'Invalid print options' })
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  const { data: shop, error: shopError } = await supabase
    .from('shops')
    .select('id, is_active, expiration_hours')
    .eq('id', shopId)
    .maybeSingle()

  if (shopError) return res.status(500).json({ error: 'Unable to verify print shop' })
  if (!shop || !shop.is_active) return res.status(404).json({ error: 'This print shop is unavailable' })

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      shop_id: shop.id,
      status: 'pending',
      client_first_name: firstName || null,
      client_phone: phone || null,
      color_mode: colorMode,
      sides: printSides,
      paper_size: paperSize,
      paper_size_other: paperSize === 'other' ? paperOther : null,
      finishing,
      copies,
      note: note || null,
      expires_at: new Date(Date.now() + shop.expiration_hours * 60 * 60 * 1000).toISOString()
    })
    .select('id, order_code, expires_at')
    .single()

  if (orderError || !order) return res.status(500).json({ error: 'Unable to create print order' })
  return res.status(201).json({ order: { id: order.id, code: order.order_code, expiresAt: order.expires_at } })
}