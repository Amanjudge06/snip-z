import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// Required Facebook/Instagram scopes for Reels publishing
const SCOPES = [
  'instagram_basic',
  'instagram_content_publish',
  'pages_show_list',
  'pages_read_engagement',
].join(',')

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from') ?? 'settings'

  const appId = process.env.INSTAGRAM_APP_ID
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI
    ?? `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/instagram/callback`

  if (!appId) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/settings?tab=account&instagram=error&reason=not_configured`
    )
  }

  const authUrl = new URL('https://www.facebook.com/v18.0/dialog/oauth')
  authUrl.searchParams.set('client_id', appId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('scope', SCOPES)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('state', from)

  return NextResponse.redirect(authUrl.toString())
}
