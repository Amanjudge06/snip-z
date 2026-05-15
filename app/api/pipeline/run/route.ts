import { NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'

export const maxDuration = 60 // Vercel max for pro plan

// Service role client — bypasses RLS for server-side storage uploads
const adminSb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// ── Research ──────────────────────────────────────────────────────────────────
async function researchTopic(niche: string): Promise<{ title: string; angle: string }> {
  const msg = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 512,
    system: 'You are a YouTube content strategist. Respond with valid JSON only. No markdown, no code fences.',
    messages: [{ role: 'user', content: `Pick ONE trending YouTube video idea for the niche: "${niche}". Return ONLY valid JSON: { "title": "YouTube title max 70 chars", "angle": "unique hook/angle" }` }],
  })
  const raw = (msg.content[0] as { text: string }).text.trim()
  try {
    return JSON.parse(raw)
  } catch {
    // Strip markdown code fences if model added them anyway
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
    return JSON.parse(cleaned)
  }
}

// ── Script ────────────────────────────────────────────────────────────────────
async function generateScript(topic: string, niche: string) {
  const msg = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    system: `You are an expert YouTube Shorts scriptwriter. Always respond with valid JSON matching this exact structure:
{
  "title": "YouTube video title (max 70 chars)",
  "description": "YouTube description (2-3 sentences)",
  "tags": ["tag1","tag2"],
  "sections": [{ "name": "Hook", "duration": "0:00 - 0:20", "script": "Word-for-word script text" }],
  "total_words": 130,
  "estimated_duration": "60 seconds"
}`,
    messages: [{ role: 'user', content: `Write a 60-second YouTube Short script about: "${topic}"\nRequirements: MAXIMUM 130 words total, punchy and fast-paced, target audience: ${niche}\nSections: Hook (0-5s, one bold statement), Core Value (6-45s, one key insight with example), CTA (46-60s, subscribe + follow for more). STRICT LIMIT: 130 words across all sections combined.` }],
  })
  const raw = (msg.content[0] as { text: string }).text.trim()
  try {
    return JSON.parse(raw)
  } catch {
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
    return JSON.parse(cleaned)
  }
}

// ── Voiceover → Supabase Storage ──────────────────────────────────────────────
async function generateVoiceover(
  sections: { script: string }[],
  voiceId: string,
  userId: string,
  videoId: string,
): Promise<{ storagePath: string; publicUrl: string }> {
  const fullText = sections.map(s => s.script).join('\n\n')

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY!,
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

  const { error } = await adminSb.storage
    .from('snip-z-audio')
    .upload(storagePath, audioBuffer, { contentType: 'audio/mpeg', upsert: true })
  if (error) throw new Error(`Storage upload failed: ${error.message}`)

  const { data: { publicUrl } } = adminSb.storage.from('snip-z-audio').getPublicUrl(storagePath)
  return { storagePath, publicUrl }
}

// ── HeyGen submit ─────────────────────────────────────────────────────────────
async function submitHeyGen(avatarId: string, audioUrl: string, title: string): Promise<string> {
  const res = await fetch('https://api.heygen.com/v2/video/generate', {
    method: 'POST',
    headers: { 'X-Api-Key': process.env.HEYGEN_API_KEY!, 'Content-Type': 'application/json' },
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
  const videoId = data.data?.video_id
  if (!videoId) throw new Error(`HeyGen returned no video_id: ${JSON.stringify(data)}`)
  return videoId
}

// ── Handler ───────────────────────────────────────────────────────────────────
export async function POST() {
  const sb = await createServerSupabase()
  const { data: { user } } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await sb.from('profiles').select('*').eq('id', user.id).single()
  if (!profile?.niche?.trim()) return NextResponse.json({ error: 'Set your niche in Settings before generating.' }, { status: 400 })

  // Rate limit: block if a video is already in the pipeline
  const { count } = await sb
    .from('videos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .not('pipeline_status', 'in', '("done","failed")')
  if ((count ?? 0) > 0) return NextResponse.json({ error: 'A video is already being generated. Wait for it to finish.' }, { status: 429 })

  const DEFAULT_VOICE = 'EXAVITQu4vr4xnSDxMaL'
  const DEFAULT_AVATAR = 'Abigail_expressive_2024112501'
  const voiceId = profile.elevenlabs_voice_id || DEFAULT_VOICE
  const avatarId = profile.heygen_avatar_id || DEFAULT_AVATAR

  // Create video row
  const { data: video, error: vidErr } = await sb
    .from('videos')
    .insert({ user_id: user.id, topic: 'Researching…', niche: profile.niche, pipeline_status: 'researching', automated: false })
    .select()
    .single()
  if (vidErr || !video) return NextResponse.json({ error: vidErr?.message ?? 'Failed to create video' }, { status: 500 })

  const videoId = video.id
  const set = (status: string, extra?: Record<string, unknown>) =>
    sb.from('videos').update({ pipeline_status: status, ...extra }).eq('id', videoId)

  try {
    // Research
    const topic = await researchTopic(profile.niche)
    await set('scripting', { topic: topic.title, research: topic })

    // Script
    const script = await generateScript(topic.title, profile.niche)
    await set('voicing', { script })

    // Voiceover
    const { storagePath, publicUrl: audioUrl } = await generateVoiceover(script.sections, voiceId, user.id, videoId)
    await set('rendering', { audio_storage_path: storagePath, audio_public_url: audioUrl })

    // HeyGen
    const heygenVideoId = await submitHeyGen(avatarId, audioUrl, script.title)
    await set('rendering', { heygen_video_id: heygenVideoId })

    return NextResponse.json({ video_id: videoId, heygen_video_id: heygenVideoId, status: 'rendering' })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[pipeline/run] error:', msg)
    await set('failed', { pipeline_error: msg })
    return NextResponse.json({ error: 'Video generation failed. Please try again.', video_id: videoId }, { status: 500 })
  }
}
