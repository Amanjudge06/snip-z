import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const GRAPH_API = 'https://graph.facebook.com/v18.0'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const state = searchParams.get('state') ?? 'settings'

  const appUrl = process.env.NEXT_PUBLIC_APP_URL

  const errorDest = state === 'onboarding'
    ? `${appUrl}/onboarding?instagram=error`
    : `${appUrl}/settings?tab=account&instagram=error`

  if (error || !code) {
    return NextResponse.redirect(`${errorDest}&reason=${error ?? 'no_code'}`)
  }

  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI
    ?? `${appUrl}/api/auth/instagram/callback`

  // Exchange code for short-lived token
  const tokenRes = await fetch(`${GRAPH_API}/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.INSTAGRAM_APP_ID,
      client_secret: process.env.INSTAGRAM_APP_SECRET,
      redirect_uri: redirectUri,
      code,
    }),
  })
  const tokenData = await tokenRes.json()
  if (!tokenRes.ok || !tokenData.access_token) {
    console.error('[instagram/callback] token exchange failed:', tokenData)
    return NextResponse.redirect(`${errorDest}&reason=token_exchange_failed`)
  }

  // Exchange short-lived token for long-lived token (60-day expiry)
  const llRes = await fetch(
    `${GRAPH_API}/oauth/access_token?grant_type=fb_exchange_token&client_id=${process.env.INSTAGRAM_APP_ID}&client_secret=${process.env.INSTAGRAM_APP_SECRET}&fb_exchange_token=${tokenData.access_token}`
  )
  const llData = await llRes.json()
  const accessToken = llData.access_token ?? tokenData.access_token
  const expiresIn = llData.expires_in ?? 5184000 // 60 days default
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString()

  // Get Facebook pages connected to this user
  const pagesRes = await fetch(
    `${GRAPH_API}/me/accounts?access_token=${accessToken}&fields=id,name,instagram_business_account`
  )
  const pagesData = await pagesRes.json()

  let igUserId = null
  let igUsername = null
  let pageId = null

  const pages = pagesData.data ?? []
  for (const page of pages) {
    if (page.instagram_business_account?.id) {
      pageId = page.id
      igUserId = page.instagram_business_account.id

      // Get Instagram username
      const igRes = await fetch(
        `${GRAPH_API}/${igUserId}?fields=username&access_token=${accessToken}`
      )
      const igData = await igRes.json()
      igUsername = igData.username ?? null
      break
    }
  }

  if (!igUserId) {
    console.error('[instagram/callback] no Instagram Business account found on any connected Facebook Page')
    return NextResponse.redirect(`${errorDest}&reason=no_instagram_business_account`)
  }

  // Verify logged-in Supabase user
  const cookieStore = cookies()
  const sbUser = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
    }
  )
  const { data: { user }, error: userError } = await sbUser.auth.getUser()
  if (userError || !user) {
    return NextResponse.redirect(`${appUrl}/auth`)
  }

  // Store tokens
  const sbAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )

  const { error: dbError } = await sbAdmin.from('instagram_tokens').upsert({
    user_id: user.id,
    access_token: accessToken,
    expires_at: expiresAt,
    instagram_user_id: igUserId,
    instagram_username: igUsername,
    page_id: pageId,
  }, { onConflict: 'user_id' })

  if (dbError) {
    console.error('[instagram/callback] db write failed:', dbError)
    return NextResponse.redirect(`${errorDest}&reason=db_write_failed`)
  }

  const successDest = state === 'onboarding'
    ? `${appUrl}/onboarding?instagram=connected`
    : `${appUrl}/settings?tab=account&instagram=connected`

  return NextResponse.redirect(successDest)
}
