import type { VercelRequest, VercelResponse } from '@vercel/node'
import { requireUser, requestBody } from '../_lib/admin'

function clean(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}
function makeSlug(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await requireUser(req, res)
  if (!auth) return
  const { client, user } = auth

  if (req.method === 'GET') {
    const { data, error } = await client.from('shops')
      .select('id, name, slug, phone, address, description, is_active, allowed_extensions, max_file_size_bytes, max_files_per_order, expiration_hours, default_language, created_at')
      .eq('owner_id', user.id).order('created_at', { ascending: true })
    if (error) return res.status(500).json({ error: 'Unable to load your shops' })
    return res.status(200).json({ shops: data ?? [] })
  }

  if (req.method === 'POST') {
    const body = requestBody(req)
    if (!body) return res.status(400).json({ error: 'Invalid request body' })
    const name = clean(body.name, 100)
    const slug = makeSlug(clean(body.slug || body.name, 100))
    if (name.length < 2 || slug.length < 2) return res.status(400).json({ error: 'Shop name and address are required' })

    const { data, error } = await client.from('shops').insert({
      owner_id: user.id,
      name,
      slug,
      phone: clean(body.phone, 40) || null,
      address: clean(body.address, 180) || null,
      description: clean(body.description, 500) || null,
      is_active: true
    }).select('id, name, slug, phone, address, description, is_active').single()

    if (error?.code === '23505') return res.status(409).json({ error: 'This shop address is already in use' })
    if (error || !data) return res.status(500).json({ error: 'Unable to create shop' })
    return res.status(201).json({ shop: data })
  }

  if (req.method === 'PATCH') {
    const body = requestBody(req)
    if (!body) return res.status(400).json({ error: 'Invalid request body' })
    const id = clean(body.id, 64)
    if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'Invalid shop identifier' })

    const changes: Record<string, unknown> = {}
    if (body.name !== undefined) changes.name = clean(body.name, 100)
    if (body.slug !== undefined) changes.slug = makeSlug(clean(body.slug, 100))
    if (body.phone !== undefined) changes.phone = clean(body.phone, 40) || null
    if (body.address !== undefined) changes.address = clean(body.address, 180) || null
    if (body.description !== undefined) changes.description = clean(body.description, 500) || null
    if (typeof body.is_active === 'boolean') changes.is_active = body.is_active
    if (Array.isArray(body.allowed_extensions)) {
      const allowed = ['pdf','doc','docx','jpg','jpeg','png','heic']
      const values = body.allowed_extensions.filter((value): value is string => typeof value === 'string' && allowed.includes(value.toLowerCase())).map(value => value.toLowerCase())
      if (values.length === 0) return res.status(400).json({ error: 'At least one file extension must be enabled' })
      changes.allowed_extensions = [...new Set(values)]
    }
    if (typeof body.max_file_size_bytes === 'number') changes.max_file_size_bytes = Math.max(1, Math.min(20971520, Math.floor(body.max_file_size_bytes)))
    if (typeof body.max_files_per_order === 'number') changes.max_files_per_order = Math.max(1, Math.min(10, Math.floor(body.max_files_per_order)))
    if (typeof body.expiration_hours === 'number') changes.expiration_hours = Math.max(1, Math.min(24, Math.floor(body.expiration_hours)))
    if (typeof body.default_language === 'string' && ['bm','fr','en','ar'].includes(body.default_language)) changes.default_language = body.default_language
    if (Object.keys(changes).length === 0) return res.status(400).json({ error: 'No valid changes supplied' })

    const { data, error } = await client.from('shops').update(changes)
      .eq('id', id).eq('owner_id', user.id)
      .select('id, name, slug, phone, address, description, is_active, allowed_extensions, max_file_size_bytes, max_files_per_order, expiration_hours, default_language')
      .maybeSingle()
    if (error?.code === '23505') return res.status(409).json({ error: 'This shop address is already in use' })
    if (error) return res.status(500).json({ error: 'Unable to update shop' })
    if (!data) return res.status(404).json({ error: 'Shop not found' })
    return res.status(200).json({ shop: data })
  }

  res.setHeader('Allow', 'GET, POST, PATCH')
  return res.status(405).json({ error: 'Method not allowed' })
}