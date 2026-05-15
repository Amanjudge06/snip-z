// @ts-nocheck
// video-completer – Supabase Edge Function (Deno)
//
// Triggered every 3 minutes by pg_cron.
// Finds all videos in 'rendering' state, polls HeyGen for status.
// When HeyGen is done → generates thumbnail → uploads to YouTube.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANTHROPIC_KEY = Deno.env.get('ANTHROPIC_API_KEY')!
const HEYGEN_KEY = Deno.env.get('HEYGEN_API_KEY')!
const IDEOGRAM_KEY = Deno.env.get('IDEOGRAM_API_KEY')!

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

// ── Poll HeyGen video status ───────────────────────────────────────────────

async function pollHeyGen(videoId: string): Promise<{ status: string; video_url?: string }> {
  const res = await fetch(`https://api.heygen.com/v1/video_status.get?video_id=${videoId}`, {
    headers: { 'X-Api-Key': HEYGEN_KEY },
  })
  const data = await res.json()
  return {
    status: data.data?.status ?? 'processing',
    video_url: data.data?.video_url,
  }
}

// ── Generate thumbnail via Claude → Ideogram ──────────────────────────────

async function generateThumbnail(title: string, description: string): Promise<string | null> {
  // Step 1: Claude writes the Ideogram prompt
  let imagePrompt: string
  try {
    const promptRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        messages: [{
          role: 'user',
          content: `Create a single Ideogram image generation prompt for a YouTube thumbnail.
Video title: "${title}"
Description: "${description}"
Rules: ONE paragraph, no line breaks, bold white text with dark outline showing the title, high-contrast, 16:9, scroll-stopping. Output raw prompt only.`,
        }],
      }),
    })
    const pData = await promptRes.json()
    imagePrompt = pData.content[0].text.trim()
  } catch {
    imagePrompt = `Bold eye-catching YouTube thumbnail for "${title}", high contrast, professional design, 16:9`
  }

  // Step 2: Ideogram generates the image
  const res = await fetch('https://api.ideogram.ai/generate', {
    method: 'POST',
    headers: { 'Api-Key': IDEOGRAM_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_request: {
        prompt: imagePrompt,
        aspect_ratio: 'ASPECT_16_9',
        model: 'V_2_TURBO',
        magic_prompt_option: 'OFF',
        num_images: 1,
      },
    }),
  })
  const data = await res.json()
  return data.data?.[0]?.url ?? null
}

// ── Upload to YouTube ─────────────────────────────────────────────────────
// Uses the user's stored OAuth tokens (from youtube_tokens table or profiles).
// For automation we need a refresh token stored at setup time.

async function uploadToYouTube(params: {
  userId: string
  videoUrl: string
  title: string
  description: string
  tags: string[]
  thumbnailUrl: string | null
}): Promise<{ video_id: string; video_url: string; studio_url: string } | null> {
  try {
    // Retrieve stored YouTube OAuth tokens for this user
    const { data: tokenRow } = await sb
      .from('youtube_tokens')
      .select('access_token, refresh_token')
      .eq('user_id', params.userId)
      .single()

    if (!tokenRow) {
      console.warn(`No YouTube tokens for user ${params.userId} — skipping upload`)
      return null
    }

    // Refresh the access token using Google OAuth
    const clientId = Deno.env.get('YOUTUBE_CLIENT_ID')!
    const clientSecret = Deno.env.get('YOUTUBE_CLIENT_SECRET')!
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: tokenRow.refresh_token,
        grant_type: 'refresh_token',
      }),
    })
    const tokenData = await tokenRes.json()
    const accessToken = tokenData.access_token
    if (!accessToken) throw new Error('Failed to refresh YouTube access token')

    // Download the HeyGen video into memory
    const videoRes = await fetch(params.videoUrl)
    if (!videoRes.ok) throw new Error('Failed to fetch HeyGen video')
    const videoBuffer = await videoRes.arrayBuffer()

    // Step 1: Init resumable upload
    const initRes = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Upload-Content-Type': 'video/mp4',
          'X-Upload-Content-Length': String(videoBuffer.byteLength),
        },
        body: JSON.stringify({
          snippet: {
            title: params.title,
            description: params.description,
            tags: params.tags,
            categoryId: '22', // People & Blogs
          },
          status: { privacyStatus: 'private' }, // auto-upload as private for safety
        }),
      }
    )
    const uploadUrl = initRes.headers.get('location')
    if (!uploadUrl) throw new Error('No upload URL from YouTube')

    // Step 2: Upload bytes
    const uploadRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(videoBuffer.byteLength),
      },
      body: videoBuffer,
    })
    const uploadData = await uploadRes.json()
    const ytVideoId = uploadData.id
    if (!ytVideoId) throw new Error('YouTube upload failed')

    // Step 3: Set thumbnail if available
    if (params.thumbnailUrl) {
      const thumbRes = await fetch(params.thumbnailUrl)
      if (thumbRes.ok) {
        const thumbBuffer = await thumbRes.arrayBuffer()
        await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${ytVideoId}&uploadType=media`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'image/jpeg',
          },
          body: thumbBuffer,
        })
      }
    }

    return {
      video_id: ytVideoId,
      video_url: `https://youtube.com/watch?v=${ytVideoId}`,
      studio_url: `https://studio.youtube.com/video/${ytVideoId}/edit`,
    }
  } catch (err) {
    console.error('YouTube upload error:', err)
    return null
  }
}

// ── Main handler ───────────────────────────────────────────────────────────

Deno.serve(async () => {
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString()

  // Find rendering videos (normal path) + any stuck in mid-pipeline states for >10 min
  const { data: videos, error } = await sb
    .from('videos')
    .select('*')
    .or(
      `and(pipeline_status.eq.rendering,heygen_video_id.not.is.null),` +
      `and(pipeline_status.in.(thumbnailing,uploading),updated_at.lt.${tenMinutesAgo})`
    )

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  if (!videos || videos.length === 0) {
    return new Response(JSON.stringify({ message: 'No videos to process' }), { status: 200 })
  }

  const results = []

  for (const video of videos) {
    try {
      // Poll HeyGen
      const { status, video_url } = await pollHeyGen(video.heygen_video_id)

      if (status === 'failed') {
        await sb.from('videos').update({ pipeline_status: 'failed', pipeline_error: 'HeyGen rendering failed' }).eq('id', video.id)
        results.push({ video_id: video.id, outcome: 'heygen_failed' })
        continue
      }

      if (status !== 'completed' || !video_url) {
        results.push({ video_id: video.id, outcome: 'still_rendering' })
        continue
      }

      // HeyGen done — move to thumbnailing
      await sb.from('videos').update({ pipeline_status: 'thumbnailing', video_url }).eq('id', video.id)

      // Generate thumbnail
      const script = video.script as { title: string; description: string; tags: string[] } | null
      const thumbnailUrl = script
        ? await generateThumbnail(script.title, script.description).catch(() => null)
        : null

      await sb.from('videos').update({ pipeline_status: 'uploading', thumbnail_url: thumbnailUrl }).eq('id', video.id)

      // Upload to YouTube
      const ytResult = script
        ? await uploadToYouTube({
            userId: video.user_id,
            videoUrl: video_url,
            title: script.title,
            description: script.description,
            tags: script.tags ?? [],
            thumbnailUrl,
          })
        : null

      // Mark done
      await sb.from('videos').update({
        pipeline_status: 'done',
        youtube_video_id: ytResult?.video_id ?? null,
        youtube_url: ytResult?.video_url ?? null,
        youtube_studio_url: ytResult?.studio_url ?? null,
      }).eq('id', video.id)

      results.push({ video_id: video.id, outcome: 'done', youtube_url: ytResult?.video_url })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`video-completer error for video ${video.id}:`, msg)
      await sb.from('videos').update({ pipeline_status: 'failed', pipeline_error: msg }).eq('id', video.id)
      results.push({ video_id: video.id, outcome: 'error', error: msg })
    }
  }

  return new Response(JSON.stringify({ processed: videos.length, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
