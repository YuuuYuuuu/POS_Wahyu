import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('app_settings')
    .select('key, value')
    .or(`user_id.eq.${user.id},user_id.is.null`)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Convert to key-value object
  const settings: Record<string, string | null> = {}
  for (const row of data ?? []) {
    settings[row.key] = row.value
  }

  return NextResponse.json({ data: settings })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()

  // Accept either { key, value } or { settings: Record<string, string> }
  const pairs: Array<{ key: string; value: string | null }> = []

  if (body.settings && typeof body.settings === 'object') {
    for (const [key, value] of Object.entries(body.settings)) {
      pairs.push({ key, value: value as string | null })
    }
  } else if (body.key) {
    pairs.push({ key: body.key, value: body.value ?? null })
  } else {
    return NextResponse.json({ error: 'key/value atau settings object wajib diisi' }, { status: 400 })
  }

  for (const pair of pairs) {
    await supabase
      .from('app_settings')
      .upsert(
        { key: pair.key, value: pair.value, user_id: user.id, updated_at: new Date().toISOString() },
        { onConflict: 'key' }
      )
  }

  return NextResponse.json({ message: 'Settings berhasil disimpan' })
}

export { POST as PUT }
