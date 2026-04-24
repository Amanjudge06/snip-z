import { google } from 'googleapis'
import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  if (error || !code) {
    return NextResponse.redirect(`${appUrl}/settings?tab=account&youtube=error&reason=${error ?? 'no_code'}`)
  }

  const redirectUri = process.env.YOUTUBE_REDIRECT_URI
    ?? `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/api/auth/youtube/callback`

  const oauth2Client = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    redirectUri
  )

  let tokens
  try {
    const { tokens: exchanged } = await oauth2Client.getToken(code)
    tokens = exchanged
  } catch (err) {
    console.error('[youtube/callback] token exchange failed:', err)
    return NextResponse.redirect(`${appUrl}/settings?tab=account&youtube=error&reason=token_exchange_failed`)
  }

  if (!tokens.refresh_token) {
    console.error('[youtube/callback] no refresh_token in response — user may need to revoke app access at myaccount.google.com/permissions and reconnect')
    return NextResponse.redirect(`${appUrl}/settings?tab=account&youtube=error&reason=no_refresh_token`)
  }

  // Verify the logged-in user from session cookie (anon client)
  const cookieStore = cookies()
  const sbUser = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() { /* read-only in callback route */ },
      },
    }
  )

  const { data: { user }, error: userError } = await sbUser.auth.getUser()
  if (userError || !user) {
    console.error('[youtube/callback] no authenticated user:', userError)
    return NextResponse.redirect(`${appUrl}/auth`)
  }

  // Optionally look up channel info
  oauth2Client.setCredentials(tokens)
  const youtube = google.youtube({ version: 'v3', auth: oauth2Client })
  let channelId = null, channelTitle = null
  try {
    const { data } = await youtube.channels.list({ part: ['snippet'], mine: true })
    channelId = data.items?.[0]?.id ?? null
    channelTitle = data.items?.[0]?.snippet?.title ?? null
  } catch (err) {
    console.warn('[youtube/callback] channel lookup failed (non-fatal):', err?.message)
  }

  // Use service role key for the DB write — bypasses RLS, correct for server-side OAuth callbacks
  const sbAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const { error: dbError } = await sbAdmin.from('youtube_tokens').upsert({
    user_id: user.id,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expiry_date: tokens.expiry_date ?? null,
    channel_id: channelId,
    channel_title: channelTitle,
  }, { onConflict: 'user_id' })

  if (dbError) {
    console.error('[youtube/callback] db write failed:', dbError)
    return NextResponse.redirect(`${appUrl}/settings?tab=account&youtube=error&reason=db_write_failed`)
  }

  return NextResponse.redirect(`${appUrl}/settings?tab=account&youtube=connected`)
}
