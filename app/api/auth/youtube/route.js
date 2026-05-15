import { google } from 'googleapis'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
]

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  // Caller can pass ?from=onboarding so the callback redirects back there
  const from = searchParams.get('from') ?? 'settings'

  const oauth2Client = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    process.env.YOUTUBE_REDIRECT_URI
  )

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',  // ensures a refresh_token is returned
    scope: SCOPES,
    prompt: 'consent',       // force consent screen so refresh_token is always issued
    state: from,             // passed back through Google OAuth untouched
  })

  return NextResponse.redirect(authUrl)
}
