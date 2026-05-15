import { google } from 'googleapis'
import { createClient } from '@supabase/supabase-js'

function getRedirectUri() {
  // Explicit override takes priority (set per-environment in hosting dashboard)
  if (process.env.YOUTUBE_REDIRECT_URI) return process.env.YOUTUBE_REDIRECT_URI
  // Fallback: derive from app URL
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  return `${appUrl}/api/auth/youtube/callback`
}

export function makeOAuthClient() {
  return new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    getRedirectUri()
  )
}

// Loads stored tokens for a user, refreshes if expired, persists new tokens.
// Returns an authenticated OAuth2 client ready to use.
export async function getAuthedClient(userId: string) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data, error } = await supabase
    .from('youtube_tokens')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !data) {
    throw new Error('No YouTube tokens found. Connect your YouTube account in Settings → Account.')
  }

  const client = makeOAuthClient()
  client.setCredentials({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expiry_date: data.expiry_date ?? undefined,
  })

  // Refresh if expired or expiring within 5 minutes
  const needsRefresh = !data.expiry_date || data.expiry_date - Date.now() < 5 * 60 * 1000

  if (needsRefresh && data.refresh_token) {
    try {
      const { credentials } = await client.refreshAccessToken()
      client.setCredentials(credentials)
      await supabase
        .from('youtube_tokens')
        .update({
          access_token: credentials.access_token,
          expiry_date: credentials.expiry_date ?? null,
        })
        .eq('user_id', userId)
    } catch (err) {
      console.error('[youtube] token refresh failed:', err)
      throw new Error('YouTube token refresh failed. Please reconnect your YouTube account in Settings.')
    }
  }

  return client
}
