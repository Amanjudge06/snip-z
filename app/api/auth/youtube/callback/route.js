import { google } from 'googleapis'
import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const state = searchParams.get('state') ?? 'settings' // 'onboarding' | 'settings'

  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  // Where to redirect on error — back to wherever the user came from
  const errorDest = state === 'onboarding'
    ? `${appUrl}/onboarding?youtube=error`
    : `${appUrl}/settings?tab=account&youtube=error`

  if (error || !code) {
    return NextResponse.redirect(`${errorDest}&reason=${error ?? 'no_code'}`)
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
    return NextResponse.redirect(`${errorDest}&reason=token_exchange_failed`)
  }

  if (!tokens.refresh_token) {
    console.error('[youtube/callback] no refresh_token — user may need to revoke app access at myaccount.google.com/permissions and reconnect')
    return NextResponse.redirect(`${errorDest}&reason=no_refresh_token`)
  }

  // Verify the logged-in user from session cookie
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

  // Look up channel info (non-fatal)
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

  // Use service role for the DB write — bypasses RLS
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
    return NextResponse.redirect(`${errorDest}&reason=db_write_failed`)
  }

  // Redirect back to where the flow started
  const successDest = state === 'onboarding'
    ? `${appUrl}/onboarding?youtube=connected`
    : `${appUrl}/settings?tab=account&youtube=connected`

  return NextResponse.redirect(successDest)
}
