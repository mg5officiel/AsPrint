import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim().toLowerCase() : ''
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return res.status(400).json({ error: 'Invalid shop address' })
  }
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: 'Server configuration is incomplete' })
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  const { data: shop, error } = await supabase
    .from('shops')
    .select('id, name, slug, phone, address, description, allowed_extensions, max_file_size_bytes, max_files_per_order, expiration_hours, default_language, is_active')
    .eq('slug', slug)
    .maybeSingle()

  if (error) return res.status(500).json({ error: 'Unable to load this print shop' })
  if (!shop || !shop.is_active) return res.status(404).json({ error: 'This print shop is unavailable' })

  return res.status(200).json({
    shop: {
      id: shop.id,
      name: shop.name,
      slug: shop.slug,
      phone: shop.phone,
      address: shop.address,
      description: shop.description,
      allowedExtensions: shop.allowed_extensions,
      maxFileSizeBytes: shop.max_file_size_bytes,
      maxFilesPerOrder: shop.max_files_per_order,
      expirationHours: shop.expiration_hours,
      language: shop.default_language
    }
  })
}