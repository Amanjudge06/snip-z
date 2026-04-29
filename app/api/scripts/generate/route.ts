import { anthropic } from '@/lib/anthropic'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// POST /api/scripts/generate
// Body: { topic, duration?, tone?, audience? }
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, string>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { topic, duration = '5-7 minutes', tone = 'engaging and educational', audience = 'general' } = body

  if (!topic?.trim()) {
    return NextResponse.json({ error: 'topic is required' }, { status: 400 })
  }

  const systemPrompt = `You are an expert YouTube scriptwriter. You write clear, engaging video scripts optimised for viewer retention.

Always respond with valid JSON matching this exact structure:
{
  "title": "YouTube video title (max 70 chars)",
  "description": "YouTube description (2-3 sentences)",
  "tags": ["tag1", "tag2"],
  "sections": [
    {
      "name": "Hook",
      "duration": "0:00 - 0:30",
      "script": "Word-for-word script text"
    }
  ],
  "total_words": 800,
  "estimated_duration": "5 minutes"
}`

  const userPrompt = `Write a YouTube script about: "${topic}"

Requirements:
- Target duration: ${duration}
- Tone: ${tone}
- Target audience: ${audience}
- Include these sections: Hook (30s), Intro, Main Content (3-5 key points), CTA, Outro
- The hook must grab attention in the first 5 seconds
- End with a clear call-to-action (like, subscribe, comment)
- Write the full word-for-word script for each section`

  try {
    const message = await anthropic.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 4096,
      messages: [{ role: 'user', content: userPrompt }],
      system: systemPrompt,
    })

    const raw = message.content[0].type === 'text' ? message.content[0].text : ''

    // Strip markdown code fences if Claude wraps the JSON
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

    let script
    try {
      script = JSON.parse(jsonStr)
    } catch {
      console.error('[scripts/generate] Failed to parse AI response:', raw)
      return NextResponse.json({ error: 'Script generation failed. Please try again.' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      topic,
      script,
      usage: message.usage,
    })
  } catch (err: unknown) {
    console.error('[scripts/generate]', err)
    return NextResponse.json({ error: 'Script generation failed. Please try again.' }, { status: 500 })
  }
}
