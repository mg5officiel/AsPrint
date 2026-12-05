import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const cronSecret = process.env.CRON_SECRET

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const authorization = req.headers.authorization
  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: 'Server configuration is incomplete' })
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  const { data: expiredOrders, error: selectError } = await supabase
    .from('orders')
    .select('id, order_items(storage_path)')
    .lte('expires_at', new Date().toISOString())
    .limit(200)

  if (selectError) {
    return res.status(500).json({ error: 'Could not retrieve expired orders' })
  }

  let deletedOrders = 0
  let failedOrders = 0

  for (const order of expiredOrders ?? []) {
    const paths = (order.order_items ?? []).map((item: { storage_path: string }) => item.storage_path)

    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from('asprint-private')
        .remove(paths)

      if (storageError) {
        failedOrders += 1
        await supabase.from('cleanup_logs').insert({
          order_id: order.id,
          operation: 'remove_storage_files',
          success: false,
          error_message: storageError.message
        })
        continue
      }
    }

    const { error: deleteError } = await supabase
      .from('orders')
      .delete()
      .eq('id', order.id)

    if (deleteError) {
      failedOrders += 1
      await supabase.from('cleanup_logs').insert({
        order_id: order.id,
        operation: 'delete_expired_order',
        success: false,
        error_message: deleteError.message
      })
      continue
    }

    deletedOrders += 1
    await supabase.from('cleanup_logs').insert({
      order_id: order.id,
      operation: 'delete_expired_order',
      success: true
    })
  }

  return res.status(200).json({
    success: true,
    scanned: expiredOrders?.length ?? 0,
    deletedOrders,
    failedOrders
  })
}