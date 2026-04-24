import { anthropic } from '@/lib/anthropic'
import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/supabase-server'

// POST /api/thumbnail/generate
// Body: { title, description?, style?, text_on_image? }
//
// Flow:
//   1. Claude builds an optimised Ideogram prompt from the video title
//   2. Ideogram generates a 16:9 YouTube thumbnail image
//   3. Returns the image URL(s)
export async function POST(request: NextRequest) {
  const { user } = await requireUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const {
    title,
    description = '',
    style = 'bold and eye-catching YouTube thumbnail',
    text_on_image = true,
  } = body as {
    title?: string
    description?: string
    style?: string
    text_on_image?: boolean
  }

  if (!title?.trim()) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 })
  }

  const apiKey = process.env.IDEOGRAM_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'IDEOGRAM_API_KEY not set' }, { status: 500 })
  }

  // Step 1 — use Claude to craft an optimised Ideogram prompt
  let imagePrompt: string
  try {
    const msg = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: `Create a single Ideogram image generation prompt for a YouTube thumbnail.

Video title: "${title}"
${description ? `Video description: "${description}"` : ''}
Style: ${style}
Include text on image: ${text_on_image}

Rules:
- The prompt must be ONE paragraph, no line breaks
- Describe the visual scene, colors, lighting, and composition in detail
- ${text_on_image ? `Include the text "${title}" as bold white text with dark outline, placed prominently` : 'No text on the image'}
- Make it high-contrast and scroll-stopping
- Optimise for 16:9 aspect ratio
- Only output the raw prompt, nothing else`,
        },
      ],
    })

    imagePrompt =
      msg.content[0].type === 'text' ? msg.content[0].text.trim() : title
  } catch (err) {
    console.error('[thumbnail/generate] Claude prompt error:', err)
    // Fallback to a basic prompt
    imagePrompt = `${style}, YouTube thumbnail for "${title}", bold text overlay, high contrast, professional design, 16:9`
  }

  // Step 2 — call Ideogram to generate the image
  try {
    const res = await fetch('https://api.ideogram.ai/generate', {
      method: 'POST',
      headers: {
        'Api-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_request: {
          prompt: imagePrompt,
          aspect_ratio: 'ASPECT_16_9',
          model: 'V_2_TURBO',               // fastest, high quality
          magic_prompt_option: 'OFF',        // we already crafted the prompt via Claude
          num_images: 2,                     // return 2 options to pick from
        },
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      console.error('[thumbnail/generate] Ideogram error:', data)
      return NextResponse.json(
        { error: 'Ideogram API error', detail: data },
        { status: res.status }
      )
    }

    const images = (data.data ?? []).map((img: Record<string, unknown>) => ({
      url: img.url,
      seed: img.seed,
      is_image_safe: img.is_image_safe,
    }))

    return NextResponse.json({
      success: true,
      title,
      prompt_used: imagePrompt,
      images,
    })
  } catch (err: unknown) {
    console.error('[thumbnail/generate]', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
