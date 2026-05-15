// @ts-nocheck
// instagram-orchestrator – Supabase Edge Function (Deno)
//
// Triggered every hour (offset by 30 min from YouTube orchestrator).
// Also called directly by /api/instagram/pipeline/start with a specific reel_id.
// Pipeline: researching → scripting → voicing → rendering (HeyGen submitted)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANTHROPIC_KEY = Deno.env.get('ANTHROPIC_API_KEY')!
const ELEVENLABS_KEY = Deno.env.get('ELEVENLABS_API_KEY')!
const HEYGEN_KEY = Deno.env.get('HEYGEN_API_KEY')!

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

// ── Anthropic helper ───────────────────────────────────────────────────────

async function callAnthropic(system: string, user: string, maxTokens = 1024): Promise<string> {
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

// ── Step 1: Research topic ─────────────────────────────────────────────────

async function researchTopic(niche: string): Promise<{ title: string; angle: string }> {
  const raw = await callAnthropic(
    'You are a viral Instagram Reels content strategist for tech/AI creators. Respond with valid JSON only.',
    `Pick ONE trending Instagram Reel idea for the niche: "${niche}".
The idea must be optimized for 45-60 second vertical video (Reels format).
Create a curiosity gap or emotional hook.
Return ONLY: { "title": "punchy reel title max 60 chars", "angle": "unique hook/angle in one sentence" }`
  )
  const json = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(json)
}

// ── Step 2: Generate script ────────────────────────────────────────────────

async function generateScript(topic: string, angle: string, niche: string) {
  const raw = await callAnthropic(
    `You are an expert Instagram Reels scriptwriter. Always respond with valid JSON.`,
    `Write a 50-second Instagram Reel script about: "${topic}"
Angle/hook: "${angle}"
Target audience: ${niche}

Structure:
- HOOK (0-3s): One punchy sentence that stops the scroll. Create a curiosity gap.
- CONTEXT (3-8s): Set up the problem in 1-2 sentences. Make it relatable.
- VALUE (8-40s): 3-4 bite-sized points. Each = 1 sentence. Use specific numbers.
- CTA (40-50s): Direct call to action.

Rules: Short sentences (max 12 words). Use "you" often. Total ~120 words. Fast pace.

Return ONLY this JSON:
{
  "hook_text": "on-screen hook text, max 8 words",
  "full_script": "complete voiceover text",
  "caption_segments": [{"text": "2-5 word chunk", "start": 0.0, "end": 2.5}],
  "key_stats": [{"number": "3", "label": "proven tips"}],
  "cta_text": "Follow for daily AI tools"
}`,
    1200
  )
  const json = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(json)
}

// ── Step 3: Generate voiceover ─────────────────────────────────────────────

async function generateVoiceover(
  scriptText: string,
  voiceId: string,
  userId: string,
  reelId: string
): Promise<{ storagePath: string; publicUrl: string }> {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': ELEVENLABS_KEY,
      'Content-Type': 'application/json',
      'Accept': 'audio/mpeg',
    },
    body: JSON.stringify({
      text: scriptText,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: { stability: 0.50, similarity_boost: 0.75, style: 0.30, use_speaker_boost: true },
    }),
  })
  if (!res.ok) throw new Error(`ElevenLabs error: ${await res.text()}`)

  const audioBuffer = await res.arrayBuffer()
  const storagePath = `${userId}/${reelId}/voiceover.mp3`

  const { error } = await sb.storage
    .from('snip-z-audio')
    .upload(storagePath, audioBuffer, { contentType: 'audio/mpeg', upsert: true })
  if (error) throw new Error(`Storage upload failed: ${error.message}`)

  const { data: { publicUrl } } = sb.storage.from('snip-z-audio').getPublicUrl(storagePath)
  return { storagePath, publicUrl }
}

// ── Step 4: Submit HeyGen job ──────────────────────────────────────────────

async function submitHeyGenJob(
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
        background: { type: 'color', value: '#0a0e1a' },
      }],
      title,
      dimension: { width: 1080, height: 1920 },
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`HeyGen error: ${JSON.stringify(data)}`)
  return data.data?.video_id as string
}

// ── Main handler ───────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  const now = new Date()

  // Allow direct single-reel trigger from the Next.js start route
  let targetReelId: string | null = null
  let targetUserId: string | null = null

  try {
    const body = await req.json()
    targetReelId = body?.reel_id ?? null
    targetUserId = body?.user_id ?? null
  } catch {}

  // Find reels to process: either the targeted one, or all scheduled ones due now
  let reels: any[] = []

  if (targetReelId) {
    const { data } = await sb
      .from('instagram_reels')
      .select('*, profiles(*), schedules(*)')
      .eq('id', targetReelId)
      .eq('pipeline_status', 'researching')
    reels = data ?? []
  } else {
    // Automated: find active instagram schedules due now
    const { data: schedules } = await sb
      .from('schedules')
      .select('*, profiles(*)')
      .eq('instagram_active', true)
      .lte('next_run', now.toISOString())

    if (!schedules || schedules.length === 0) {
      return new Response(JSON.stringify({ message: 'No Instagram schedules due' }), { status: 200 })
    }

    // Create reel records for each due schedule
    for (const sched of schedules) {
      const profile = sched.profiles as any
      const { data: reel } = await sb
        .from('instagram_reels')
        .insert({
          user_id: sched.user_id,
          topic: 'TBD',
          niche: profile?.niche ?? 'Tech & AI',
          pipeline_status: 'researching',
          automated: true,
        })
        .select()
        .single()
      if (reel) reels.push({ ...reel, profiles: profile, schedules: sched })
    }
  }

  if (reels.length === 0) {
    return new Response(JSON.stringify({ message: 'Nothing to process' }), { status: 200 })
  }

  const results = []
  const DEFAULT_VOICE = 'EXAVITQu4vr4xnSDxMaL'
  const DEFAULT_AVATAR = 'Abigail_expressive_2024112501'

  for (const reel of reels) {
    const profile = reel.profiles as any
    const userId = reel.user_id
    const reelId = reel.id
    const niche = profile?.niche ?? 'Tech & AI'
    const voiceId = profile?.elevenlabs_voice_id ?? DEFAULT_VOICE
    const avatarId = profile?.heygen_avatar_id ?? DEFAULT_AVATAR

    const setStatus = (status: string, extra?: Record<string, unknown>) =>
      sb.from('instagram_reels').update({ pipeline_status: status, ...extra }).eq('id', reelId)

    try {
      // Step 1: Research
      const topic = await researchTopic(niche)
      await setStatus('scripting', { topic: topic.title, research: topic })

      // Step 2: Script
      const script = await generateScript(topic.title, topic.angle, niche)
      await setStatus('voicing', { hook_text: script.hook_text, script })

      // Step 3: Voiceover
      const { storagePath, publicUrl: audioUrl } = await generateVoiceover(
        script.full_script, voiceId, userId, reelId
      )
      await setStatus('rendering', { audio_storage_path: storagePath, audio_public_url: audioUrl })

      // Step 4: HeyGen
      const heygenVideoId = await submitHeyGenJob(avatarId, audioUrl, topic.title)
      await setStatus('rendering', { heygen_video_id: heygenVideoId })

      // Update schedule next_run if automated
      if (reel.automated && reel.schedules) {
        const sched = reel.schedules
        const nextRun = new Date(now.getTime() + 86_400_000)
        await sb.from('schedules')
          .update({ last_run: now.toISOString(), next_run: nextRun.toISOString() })
          .eq('id', sched.id)
      }

      results.push({ reel_id: reelId, user_id: userId, status: 'rendering' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[instagram-orchestrator] reel ${reelId} failed:`, msg)
      await setStatus('failed', { pipeline_error: 'Pipeline failed during generation' })
      results.push({ reel_id: reelId, status: 'failed' })
    }
  }

  return new Response(JSON.stringify({ processed: results.length, results }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
