import { createClient } from '@supabase/supabase-js'

const GRAPH_API = 'https://graph.facebook.com/v18.0'

export interface InstagramToken {
  access_token: string
  expires_at: string | null
  instagram_user_id: string | null
  instagram_username: string | null
  page_id: string | null
}

// ── Token retrieval ──────────────────────────────────────────────────────────

export async function getInstagramToken(userId: string): Promise<InstagramToken> {
  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data, error } = await sb
    .from('instagram_tokens')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !data) throw new Error('No Instagram account connected')

  // Refresh token if expiring within 7 days
  if (data.expires_at) {
    const expiresAt = new Date(data.expires_at)
    const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    if (expiresAt < sevenDaysFromNow) {
      const refreshed = await refreshLongLivedToken(data.access_token)
      const newExpiresAt = new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
      await sb.from('instagram_tokens').update({
        access_token: refreshed.access_token,
        expires_at: newExpiresAt,
      }).eq('user_id', userId)
      return { ...data, access_token: refreshed.access_token, expires_at: newExpiresAt }
    }
  }

  return data
}

async function refreshLongLivedToken(token: string) {
  const res = await fetch(
    `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${token}`
  )
  const data = await res.json()
  if (!res.ok) throw new Error(`Token refresh failed: ${JSON.stringify(data)}`)
  return data as { access_token: string; expires_in: number }
}

// ── Reel publishing ──────────────────────────────────────────────────────────

export async function publishReel(opts: {
  igUserId: string
  accessToken: string
  videoUrl: string
  caption: string
}) {
  const { igUserId, accessToken, videoUrl, caption } = opts

  // Step 1: Create media container
  const createRes = await fetch(`${GRAPH_API}/${igUserId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      media_type: 'REELS',
      video_url: videoUrl,
      caption,
      share_to_feed: true,
      access_token: accessToken,
    }),
  })
  const createData = await createRes.json()
  if (!createRes.ok || !createData.id) {
    throw new Error(`Container creation failed: ${JSON.stringify(createData)}`)
  }
  const creationId = createData.id as string

  // Step 2: Poll until container is ready (max 5 min)
  const maxWait = 300_000
  const pollInterval = 5_000
  const start = Date.now()

  while (Date.now() - start < maxWait) {
    await new Promise(r => setTimeout(r, pollInterval))
    const statusRes = await fetch(
      `${GRAPH_API}/${creationId}?fields=status_code&access_token=${accessToken}`
    )
    const statusData = await statusRes.json()
    if (statusData.status_code === 'FINISHED') break
    if (statusData.status_code === 'ERROR') {
      throw new Error(`Container processing failed: ${JSON.stringify(statusData)}`)
    }
  }

  // Step 3: Publish
  const pubRes = await fetch(`${GRAPH_API}/${igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creation_id: creationId, access_token: accessToken }),
  })
  const pubData = await pubRes.json()
  if (!pubRes.ok || !pubData.id) {
    throw new Error(`Publish failed: ${JSON.stringify(pubData)}`)
  }
  const mediaId = pubData.id as string

  // Step 4: Get permalink
  const linkRes = await fetch(
    `${GRAPH_API}/${mediaId}?fields=permalink&access_token=${accessToken}`
  )
  const linkData = await linkRes.json()

  return { mediaId, permalink: linkData.permalink ?? null }
}

// ── Caption + hashtag generation ─────────────────────────────────────────────

export function buildCaption(hookText: string, ctaText: string, niche: string): string {
  const nicheHashtags: Record<string, string[]> = {
    'Tech & AI':                ['#AI', '#ArtificialIntelligence', '#Tech', '#MachineLearning', '#AITools', '#FutureOfWork', '#ChatGPT', '#Innovation'],
    'Personal Finance':         ['#PersonalFinance', '#MoneyTips', '#Investing', '#WealthBuilding', '#FinancialFreedom', '#Money', '#Finance'],
    'Fitness & Health':         ['#Fitness', '#Health', '#Workout', '#HealthyLifestyle', '#FitnessMotivation', '#Wellness', '#Exercise'],
    'Productivity':             ['#Productivity', '#TimeManagement', '#WorkSmart', '#Efficiency', '#LifeHacks', '#Success', '#Mindset'],
    'Business & Entrepreneurship': ['#Entrepreneur', '#Business', '#StartUp', '#BusinessTips', '#Success', '#Marketing', '#CEO'],
    'Mindset & Self-Help':      ['#Mindset', '#SelfImprovement', '#PersonalDevelopment', '#Motivation', '#GrowthMindset', '#Success'],
    'Crypto & Web3':            ['#Crypto', '#Web3', '#Bitcoin', '#Blockchain', '#DeFi', '#NFT', '#CryptoNews'],
  }

  const tags = nicheHashtags[niche] ?? ['#Tech', '#AI', '#Innovation', '#Viral', '#Trending']
  const universalTags = ['#Reels', '#InstagramReels', '#Viral', '#FYP', '#Trending', '#LearnOnInstagram']
  const allTags = [...tags, ...universalTags].slice(0, 20).join(' ')

  return `${hookText}\n\n${ctaText}\n\n${allTags}`
}

// ── Background style selector ────────────────────────────────────────────────

export function selectBackgroundStyle(niche: string, topic: string): string {
  const lower = `${niche} ${topic}`.toLowerCase()
  if (lower.includes('ai') || lower.includes('machine learning') || lower.includes('neural') || lower.includes('data')) return 'particle_field'
  if (lower.includes('future') || lower.includes('prediction') || lower.includes('web3') || lower.includes('crypto')) return 'neon_grid'
  if (lower.includes('product') || lower.includes('review') || lower.includes('tutorial') || lower.includes('how to')) return 'clean_gradient'
  if (lower.includes('philosophy') || lower.includes('mindset') || lower.includes('self')) return 'abstract_mesh'
  return 'dark_tech'
}
