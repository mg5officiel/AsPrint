import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export function adminClient(): SupabaseClient | null {
  if (!url || !serviceKey) return null
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
}

export async function requireUser(req: VercelRequest, res: VercelResponse): Promise<{ client: SupabaseClient; user: User } | null> {
  const client = adminClient()
  if (!client) {
    res.status(500).json({ error: 'Server configuration is incomplete' })
    return null
  }

  const authorization = req.headers.authorization
  const token = typeof authorization === 'string' && authorization.startsWith('Bearer ')
    ? authorization.slice(7).trim()
    : ''
  if (!token) {
    res.status(401).json({ error: 'Authentication required' })
    return null
  }

  const { data, error } = await client.auth.getUser(token)
  if (error || !data.user) {
    res.status(401).json({ error: 'Invalid or expired session' })
    return null
  }
  return { client, user: data.user }
}

export function requestBody(req: VercelRequest): Record<string, unknown> | null {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null
  } catch {
    return null
  }
}