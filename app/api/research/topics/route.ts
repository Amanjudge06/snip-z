import { anthropic } from '@/lib/anthropic'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// POST /api/research/topics
// Body: { niche, count? }
// Returns trending topic ideas with angles and hooks
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { niche, count = 5 } = body as { niche?: string; count?: number }
  if (!niche?.trim()) return NextResponse.json({ error: 'niche is required' }, { status: 400 })

  const systemPrompt = `You are a YouTube content strategist specializing in viral video ideation.
Respond with valid JSON only — no markdown, no commentary.`

  const userPrompt = `Generate ${count} trending YouTube video ideas for the niche: "${niche}".

Today's context: Focus on topics that are currently relevant, searchable, and have strong viewer intent.

Return this exact JSON structure:
{
  "topics": [
    {
      "id": "1",
      "title": "Compelling YouTube title (max 70 chars)",
      "angle": "The unique angle or hook that makes this video stand out",
      "why_trending": "Why this topic is getting traction right now (1-2 sentences)",
      "estimated_views": "Low | Medium | High | Viral",
      "difficulty": "Easy | Medium | Hard"
    }
  ]
}`

  try {
    const msg = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const raw = msg.content[0].type === 'text' ? msg.content[0].text : ''
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

    let result
    try { result = JSON.parse(jsonStr) } catch {
      console.error('[research/topics] Failed to parse AI response:', raw)
      return NextResponse.json({ error: 'Research generation failed. Please try again.' }, { status: 500 })
    }

    return NextResponse.json({ success: true, niche, topics: result.topics })
  } catch (err: unknown) {
    console.error('[research/topics]', err)
    return NextResponse.json({ error: 'Research generation failed. Please try again.' }, { status: 500 })
  }
}
