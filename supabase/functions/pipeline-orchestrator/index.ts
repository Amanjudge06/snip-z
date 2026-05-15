// @ts-nocheck
// pipeline-orchestrator – Supabase Edge Function (Deno)
//
// Triggered every hour by pg_cron.
// Finds all active schedules whose next_run is now (or overdue),
// and for each user kicks off the full video pipeline:
//   research → script → voiceover (upload to storage) → HeyGen submit
//
// The HeyGen polling + thumbnail + YouTube upload is handled by
// the separate `video-completer` function which runs every 3 minutes.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANTHROPIC_KEY = Deno.env.get('ANTHROPIC_API_KEY')!
const ELEVENLABS_KEY = Deno.env.get('ELEVENLABS_API_KEY')!
const HEYGEN_KEY = Deno.env.get('HEYGEN_API_KEY')!

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

// ── Helpers ────────────────────────────────────────────────────────────────

function nextRunAfter(schedule: { run_days: string[]; run_time: string; timezone: string }): Date {
  const tz = schedule.timezone || 'UTC'
  const now = new Date()
  const [hh, mm] = schedule.run_time.split(':').map(Number)
  const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`

  for (let offset = 0; offset <= 7; offset++) {
    const probe = new Date(now.getTime() + offset * 86_400_000)

    // Weekday name and date string in the user's actual timezone
    const dayName = probe.toLocaleDateString('en-US', { weekday: 'short', timeZone: tz }).toLowerCase()
    const dateInTz = probe.toLocaleDateString('en-CA', { timeZone: tz }) // 'YYYY-MM-DD'

    if (!schedule.run_days.includes(dayName)) continue

    // Convert run_time in user's timezone → UTC using the Intl offset trick
    const utcGuess = new Date(`${dateInTz}T${timeStr}:00.000Z`)
    const tzWall  = new Date(utcGuess.toLocaleString('en-US', { timeZone: tz }))
    const utcWall = new Date(utcGuess.toLocaleString('en-US', { timeZone: 'UTC' }))
    const targetUtc = new Date(utcGuess.getTime() + (utcWall.getTime() - tzWall.getTime()))

    if (targetUtc > now) return targetUtc
  }

  return new Date(now.getTime() + 86_400_000)
}

async function callAnthropic(system: string, user: string, maxTokens = 2048): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`Anthropic error: ${JSON.stringify(data)}`)
  return data.content[0].text as string
}

// ── Step: Research trending topic ──────────────────────────────────────────

async function researchTopic(niche: string): Promise<{ title: string; angle: string }> {
  const raw = await callAnthropic(
    'You are a YouTube content strategist. Respond with valid JSON only.',
    `Pick ONE trending YouTube video idea for the niche: "${niche}".
Return: { "title": "YouTube title max 70 chars", "angle": "unique hook/angle" }`
  )
  const json = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(json)
}

// ── Step: Generate script ──────────────────────────────────────────────────

async function generateScript(topic: string, niche: string) {
  const raw = await callAnthropic(
    `You are an expert YouTube Shorts scriptwriter. Always respond with valid JSON matching this exact structure:
{
  "title": "YouTube video title (max 70 chars)",
  "description": "YouTube description (2-3 sentences)",
  "tags": ["tag1", "tag2"],
  "sections": [{ "name": "Hook", "duration": "0:00 - 0:20", "script": "Word-for-word script text" }],
  "total_words": 130,
  "estimated_duration": "60 seconds"
}`,
    `Write a 60-second YouTube Short script about: "${topic}"
Requirements: MAXIMUM 130 words total, punchy and fast-paced, target audience: ${niche}
Sections: Hook (0-5s, one bold statement), Core Value (6-45s, one key insight with example), CTA (46-60s, subscribe + follow for more). STRICT LIMIT: 130 words across all sections combined.`,
    1024
  )
  const json = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(json)
}

// ── Step: Generate voiceover + upload to Supabase Storage ─────────────────

async function generateVoiceover(
  script: { sections: { script: string }[] },
  voiceId: string,
  userId: string,
  videoId: string
): Promise<{ storagePath: string; publicUrl: string }> {
  const fullText = script.sections.map(s => s.script).join('\n\n')

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': ELEVENLABS_KEY,
      'Content-Type': 'application/json',
      'Accept': 'audio/mpeg',
    },
    body: JSON.stringify({
      text: fullText,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.0, use_speaker_boost: true },
    }),
  })
  if (!res.ok) throw new Error(`ElevenLabs error: ${await res.text()}`)

  const audioBuffer = await res.arrayBuffer()
  const storagePath = `${userId}/${videoId}/voiceover.mp3`

  const { error } = await sb.storage
    .from('snip-z-audio')
    .upload(storagePath, audioBuffer, { contentType: 'audio/mpeg', upsert: true })
  if (error) throw new Error(`Storage upload failed: ${error.message}`)

  const { data: { publicUrl } } = sb.storage
    .from('snip-z-audio')
    .getPublicUrl(storagePath)

  return { storagePath, publicUrl }
}

// ── Step: Submit HeyGen video job ──────────────────────────────────────────

async function submitHeyGenJob(
  scriptText: string,
  avatarId: string,
  audioUrl: string,
  title: string
): Promise<string> {
  const res = await fetch('https://api.heygen.com/v2/video/generate', {
    method: 'POST',
    headers: { 'X-Api-Key': HEYGEN_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      video_inputs: [{
        character: { type: 'avatar', avatar_id: avatarId, avatar_style: 'normal' },
        voice: { type: 'audio', audio_url: audioUrl },
        background: { type: 'color', value: '#0a0a0f' },
      }],
      title,
      dimension: { width: 1080, height: 1920 }, // portrait for YouTube Shorts
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`HeyGen error: ${JSON.stringify(data)}`)
  return data.data?.video_id as string
}

// ── Main handler ───────────────────────────────────────────────────────────

Deno.serve(async () => {
  const now = new Date()

  // 1. Find all active schedules that are due
  const { data: schedules, error: schedErr } = await sb
    .from('schedules')
    .select('*, profiles(*)')
    .eq('active', true)
    .lte('next_run', now.toISOString())

  if (schedErr) {
    console.error('Failed to fetch schedules:', schedErr)
    return new Response(JSON.stringify({ error: schedErr.message }), { status: 500 })
  }

  if (!schedules || schedules.length === 0) {
    return new Response(JSON.stringify({ message: 'No schedules due', checked_at: now }), { status: 200 })
  }

  const results = []

  for (const sched of schedules) {
    const profile = sched.profiles as {
      niche: string; heygen_avatar_id: string; elevenlabs_voice_id: string
    }
    const userId = sched.user_id

    // Create a video record in "researching" state
    const { data: video, error: vidErr } = await sb
      .from('videos')
      .insert({
        user_id: userId,
        topic: 'TBD',
        niche: profile.niche,
        pipeline_status: 'researching',
        automated: true,
      })
      .select()
      .single()

    if (vidErr || !video) {
      console.error(`Failed to create video for user ${userId}:`, vidErr)
      continue
    }

    const videoId = video.id
    const setStatus = (status: string, extra?: Record<string, unknown>) =>
      sb.from('videos').update({ pipeline_status: status, ...extra }).eq('id', videoId)

    try {
      // ── Step 0: Research ──────────────────────────────────────────────
      const topic = await researchTopic(profile.niche || 'general')
      await setStatus('scripting', { topic: topic.title, research: topic })

      // ── Step 1: Script ────────────────────────────────────────────────
      const script = await generateScript(topic.title, profile.niche)
      await setStatus('voicing', { script })

      // ── Step 2: Voiceover → Supabase Storage ──────────────────────────
      const DEFAULT_VOICE = 'EXAVITQu4vr4xnSDxMaL'
      const voiceId = profile.elevenlabs_voice_id || DEFAULT_VOICE
      const { storagePath, publicUrl: audioUrl } = await generateVoiceover(script, voiceId, userId, videoId)
      await setStatus('rendering', { audio_storage_path: storagePath, audio_public_url: audioUrl })

      // ── Step 3: Submit HeyGen (async — video-completer polls this) ─────
      const DEFAULT_AVATAR = 'Abigail_expressive_2024112501'
      const avatarId = profile.heygen_avatar_id || DEFAULT_AVATAR
      const heygenVideoId = await submitHeyGenJob(
        script.sections.map((s: { script: string }) => s.script).join(' '),
        avatarId,
        audioUrl,
        script.title
      )
      await setStatus('rendering', { heygen_video_id: heygenVideoId })

      // ── Update schedule: set next_run ─────────────────────────────────
      const nextRun = nextRunAfter({ run_days: sched.run_days, run_time: sched.run_time, timezone: sched.timezone })
      await sb.from('schedules').update({ last_run: now.toISOString(), next_run: nextRun.toISOString() }).eq('id', sched.id)

      results.push({ user_id: userId, video_id: videoId, status: 'rendering', next_run: nextRun })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`Pipeline failed for user ${userId}:`, msg)
      await setStatus('failed', { pipeline_error: msg })
      results.push({ user_id: userId, video_id: videoId, status: 'failed', error: msg })
    }
  }

  return new Response(JSON.stringify({ processed: results.length, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
