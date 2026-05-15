// @ts-nocheck
// instagram-completer – Supabase Edge Function (Deno)
//
// Runs every 3 minutes. Polls HeyGen for render completion, triggers
// FFMPEG compositing via the Next.js /api/instagram/compose route,
// then uploads the final video to Instagram.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const HEYGEN_KEY = Deno.env.get('HEYGEN_API_KEY')!
const APP_URL = Deno.env.get('NEXT_PUBLIC_APP_URL')!

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

// ── HeyGen polling ─────────────────────────────────────────────────────────

async function pollHeyGen(videoId: string): Promise<{ status: string; video_url: string | null }> {
  const res = await fetch(
    `https://api.heygen.com/v1/video_status.get?video_id=${videoId}`,
    { headers: { 'X-Api-Key': HEYGEN_KEY } }
  )
  const data = await res.json()
  if (!res.ok) throw new Error(`HeyGen poll failed: ${JSON.stringify(data)}`)
  return {
    status: data.data?.status ?? 'processing',
    video_url: data.data?.video_url ?? null,
  }
}

// ── Estimate duration from voiceover storage path ──────────────────────────
// Fallback to 55s (spec sweet spot) when we can't determine actual duration

function estimateDuration(): number {
  return 55
}

// ── Instagram upload ───────────────────────────────────────────────────────

async function uploadToInstagram(opts: {
  igUserId: string
  accessToken: string
  videoUrl: string
  caption: string
}): Promise<{ mediaId: string; permalink: string | null }> {
  const GRAPH = 'https://graph.facebook.com/v18.0'
  const { igUserId, accessToken, videoUrl, caption } = opts

  // Create container
  const createRes = await fetch(`${GRAPH}/${igUserId}/media`, {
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

  // Poll until ready (max 4 min)
  const maxWait = 240_000
  const pollEvery = 6_000
  const start = Date.now()
  while (Date.now() - start < maxWait) {
    await new Promise(r => setTimeout(r, pollEvery))
    const s = await fetch(
      `${GRAPH}/${createData.id}?fields=status_code&access_token=${accessToken}`
    ).then(r => r.json())
    if (s.status_code === 'FINISHED') break
    if (s.status_code === 'ERROR') throw new Error(`Container error: ${JSON.stringify(s)}`)
  }

  // Publish
  const pubRes = await fetch(`${GRAPH}/${igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creation_id: createData.id, access_token: accessToken }),
  })
  const pubData = await pubRes.json()
  if (!pubRes.ok || !pubData.id) throw new Error(`Publish failed: ${JSON.stringify(pubData)}`)

  const linkData = await fetch(
    `${GRAPH}/${pubData.id}?fields=permalink&access_token=${accessToken}`
  ).then(r => r.json())

  return { mediaId: pubData.id, permalink: linkData.permalink ?? null }
}

// ── Build Instagram caption ────────────────────────────────────────────────

function buildCaption(hookText: string, ctaText: string, niche: string): string {
  const nicheTagMap: Record<string, string[]> = {
    'Tech & AI': ['#AI', '#Tech', '#ArtificialIntelligence', '#AITools', '#MachineLearning', '#FutureOfWork', '#Innovation', '#ChatGPT'],
    'Personal Finance': ['#PersonalFinance', '#Money', '#Investing', '#FinancialFreedom', '#WealthBuilding', '#Finance'],
    'Fitness & Health': ['#Fitness', '#Health', '#Workout', '#Wellness', '#HealthyLifestyle', '#FitnessMotivation'],
    'Productivity': ['#Productivity', '#TimeManagement', '#LifeHacks', '#WorkSmart', '#Efficiency', '#Success'],
    'Crypto & Web3': ['#Crypto', '#Web3', '#Bitcoin', '#Blockchain', '#DeFi', '#CryptoNews'],
    'Business & Entrepreneurship': ['#Entrepreneur', '#Business', '#StartUp', '#BusinessTips', '#Marketing', '#Success'],
    'Mindset & Self-Help': ['#Mindset', '#SelfImprovement', '#Motivation', '#PersonalDevelopment', '#GrowthMindset'],
  }
  const tags = nicheTagMap[niche] ?? ['#Tech', '#AI', '#Innovation']
  const universal = ['#Reels', '#InstagramReels', '#Viral', '#FYP', '#Trending', '#LearnOnInstagram']
  return `${hookText}\n\n${ctaText}\n\n${[...tags, ...universal].slice(0, 20).join(' ')}`
}

// ── Main handler ───────────────────────────────────────────────────────────

Deno.serve(async () => {
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString()

  // Find: rendering reels with heygen_video_id, OR stuck compositing/uploading >10 min
  const { data: reels, error } = await sb
    .from('instagram_reels')
    .select('*')
    .or(
      `and(pipeline_status.eq.rendering,heygen_video_id.not.is.null),` +
      `and(pipeline_status.in.(compositing,uploading),updated_at.lt.${tenMinAgo})`
    )

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
  if (!reels || reels.length === 0) {
    return new Response(JSON.stringify({ message: 'No Instagram reels to process' }), { status: 200 })
  }

  const results = []

  for (const reel of reels) {
    const setStatus = (status: string, extra?: Record<string, unknown>) =>
      sb.from('instagram_reels').update({ pipeline_status: status, ...extra }).eq('id', reel.id)

    try {
      // ── A: Poll HeyGen for rendering reels ────────────────────────────
      if (reel.pipeline_status === 'rendering' && reel.heygen_video_id) {
        const { status, video_url } = await pollHeyGen(reel.heygen_video_id)

        if (status === 'processing' || status === 'pending') {
          results.push({ reel_id: reel.id, action: 'waiting_for_heygen' })
          continue
        }

        if (status === 'failed' || !video_url) {
          await setStatus('failed', { pipeline_error: 'HeyGen rendering failed' })
          results.push({ reel_id: reel.id, action: 'heygen_failed' })
          continue
        }

        // HeyGen done — trigger FFMPEG compositing
        await setStatus('compositing', { heygen_video_url: video_url })

        const script = reel.script as any ?? {}
        const captionSegments = script.caption_segments ?? []
        const duration = estimateDuration()

        const composeRes = await fetch(`${APP_URL}/api/instagram/compose`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            reel_id: reel.id,
            heygen_video_url: video_url,
            hook_text: reel.hook_text ?? script.hook_text ?? '',
            cta_text: script.cta_text ?? 'Follow for more',
            caption_segments: captionSegments,
            duration,
          }),
        })

        if (!composeRes.ok) {
          const composeData = await composeRes.json().catch(() => ({}))
          throw new Error(`Compose failed: ${composeData.error ?? composeRes.status}`)
        }

        const composeData = await composeRes.json()

        // ── B: Upload to Instagram ──────────────────────────────────────
        const { data: igToken } = await sb
          .from('instagram_tokens')
          .select('access_token, instagram_user_id')
          .eq('user_id', reel.user_id)
          .single()

        if (!igToken?.instagram_user_id) {
          await setStatus('failed', { pipeline_error: 'Instagram account not connected' })
          results.push({ reel_id: reel.id, action: 'no_instagram_token' })
          continue
        }

        const caption = buildCaption(
          reel.hook_text ?? script.hook_text ?? reel.topic,
          script.cta_text ?? 'Follow for more',
          reel.niche ?? 'Tech & AI'
        )

        const { mediaId, permalink } = await uploadToInstagram({
          igUserId: igToken.instagram_user_id,
          accessToken: igToken.access_token,
          videoUrl: composeData.composed_url,
          caption,
        })

        await setStatus('done', {
          instagram_media_id: mediaId,
          instagram_permalink: permalink,
        })

        results.push({ reel_id: reel.id, action: 'published', permalink })

      } else if (['compositing', 'uploading'].includes(reel.pipeline_status)) {
        // ── C: Retry stuck compositing/uploading reels ─────────────────
        if (!reel.heygen_video_url) {
          await setStatus('failed', { pipeline_error: 'Stuck with no video URL' })
          continue
        }

        if (reel.pipeline_status === 'compositing') {
          // Re-trigger compositing
          const script = reel.script as any ?? {}
          await fetch(`${APP_URL}/api/instagram/compose`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              reel_id: reel.id,
              heygen_video_url: reel.heygen_video_url,
              hook_text: reel.hook_text ?? script.hook_text ?? '',
              cta_text: script.cta_text ?? 'Follow for more',
              caption_segments: script.caption_segments ?? [],
              duration: estimateDuration(),
            }),
          })
          results.push({ reel_id: reel.id, action: 'retried_compositing' })
        } else {
          // Re-try Instagram upload
          if (!reel.composed_video_url) {
            await setStatus('failed', { pipeline_error: 'No composed video URL for retry' })
            continue
          }

          const { data: igToken } = await sb
            .from('instagram_tokens')
            .select('access_token, instagram_user_id')
            .eq('user_id', reel.user_id)
            .single()

          if (!igToken?.instagram_user_id) {
            await setStatus('failed', { pipeline_error: 'Instagram account not connected' })
            continue
          }

          const script = reel.script as any ?? {}
          const caption = buildCaption(
            reel.hook_text ?? reel.topic,
            script.cta_text ?? 'Follow for more',
            reel.niche ?? 'Tech & AI'
          )

          const { mediaId, permalink } = await uploadToInstagram({
            igUserId: igToken.instagram_user_id,
            accessToken: igToken.access_token,
            videoUrl: reel.composed_video_url,
            caption,
          })

          await setStatus('done', { instagram_media_id: mediaId, instagram_permalink: permalink })
          results.push({ reel_id: reel.id, action: 'retried_upload_success', permalink })
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[instagram-completer] reel ${reel.id} failed:`, msg)
      await setStatus('failed', { pipeline_error: 'Processing failed' })
      results.push({ reel_id: reel.id, action: 'error' })
    }
  }

  return new Response(JSON.stringify({ processed: results.length, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
