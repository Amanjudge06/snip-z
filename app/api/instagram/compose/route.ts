import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'
import ffmpegStatic from 'ffmpeg-static'

export const maxDuration = 300

const execFileAsync = promisify(execFile)

// Called internally by instagram-completer edge function with service role key as Bearer token
export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization') ?? ''
  if (auth !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: {
    reel_id: string
    heygen_video_url: string
    hook_text: string
    cta_text: string
    caption_segments: { text: string; start: number; end: number }[]
    duration: number
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { reel_id, heygen_video_url, hook_text, cta_text, caption_segments, duration } = body

  if (!reel_id || !heygen_video_url) {
    return NextResponse.json({ error: 'reel_id and heygen_video_url are required' }, { status: 400 })
  }

  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const tmpDir = '/tmp'
  const videoPath = path.join(tmpDir, `${reel_id}-input.mp4`)
  const outputPath = path.join(tmpDir, `${reel_id}-output.mp4`)
  const fontPath = path.join(process.cwd(), 'public', 'fonts', 'Montserrat-Bold.ttf')

  try {
    // Download HeyGen video to /tmp
    const videoRes = await fetch(heygen_video_url)
    if (!videoRes.ok) throw new Error(`Failed to fetch video: ${videoRes.status}`)
    const videoBuffer = Buffer.from(await videoRes.arrayBuffer())
    fs.writeFileSync(videoPath, videoBuffer)

    // Build FFMPEG filter complex
    const safeHook = escapeDrawtext(hook_text ?? '')
    const safeCta = escapeDrawtext(cta_text ?? 'Follow for more')
    const ctaStart = Math.max(0, (duration ?? 60) - 5)
    const fontArg = fs.existsSync(fontPath) ? fontPath : ''

    // Chain all video filters as a single filter string
    const videoFilters: string[] = []

    // Layer 6A: Color grade — teal shadows + orange highlights
    videoFilters.push('[0:v]colorchannelmixer=rr=1.0:rg=0.02:rb=0.05:gr=0.02:gg=0.95:gb=0.05:br=0.02:bg=0.1:bb=1.0')
    videoFilters.push('eq=contrast=1.2:saturation=0.95:brightness=0.01')

    // Layer 6B: Vignette
    videoFilters.push('vignette=PI/4:0.35:0.7:0.0:0.0')

    // Layer 6C: Film grain
    videoFilters.push('noise=alls=8:allf=t+u')

    // Layer 4A: Hook text (0 → 2.5s)
    if (safeHook && fontArg) {
      videoFilters.push(
        `drawtext=fontfile='${fontArg}':text='${safeHook}':fontsize=72:fontcolor=white:` +
        `x=(w-text_w)/2:y=h*0.1:` +
        `shadowcolor=black@0.8:shadowx=2:shadowy=3:` +
        `enable='between(t,0,2.5)'`
      )
    }

    // Layer 4B: Caption overlays (up to 8 segments to keep command length sane)
    if (fontArg) {
      for (const seg of (caption_segments ?? []).slice(0, 8)) {
        const safeText = escapeDrawtext(seg.text)
        videoFilters.push(
          `drawtext=fontfile='${fontArg}':text='${safeText}':fontsize=38:fontcolor=white:` +
          `x=(w-text_w)/2:y=h*0.76:` +
          `box=1:boxcolor=black@0.5:boxborderw=12:` +
          `enable='between(t,${seg.start},${seg.end})'`
        )
      }
    }

    // Layer 4D: CTA text (last 5s)
    if (safeCta && fontArg) {
      videoFilters.push(
        `drawtext=fontfile='${fontArg}':text='${safeCta}':fontsize=52:fontcolor=#00D4AA:` +
        `x=(w-text_w)/2:y=h*0.82:` +
        `enable='gte(t,${ctaStart})'`
      )
    }

    // Last filter gets output label
    const filterStr = videoFilters.join(',') + '[vout]'

    const args = [
      '-y',
      '-i', videoPath,
      '-filter_complex', filterStr,
      '-map', '[vout]',
      '-map', '0:a',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '23',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      outputPath,
    ]

    await execFileAsync(ffmpegStatic as string, args, {
      maxBuffer: 200 * 1024 * 1024,
      timeout: 240_000,
    })

    // Upload composed video to Supabase Storage
    const outputBuffer = fs.readFileSync(outputPath)
    const storagePath = `${reel_id}/composed.mp4`

    const { error: uploadError } = await sb.storage
      .from('snip-z-reels')
      .upload(storagePath, outputBuffer, {
        contentType: 'video/mp4',
        upsert: true,
      })

    if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`)

    const { data: { publicUrl } } = sb.storage
      .from('snip-z-reels')
      .getPublicUrl(storagePath)

    // Update reel record
    await sb.from('instagram_reels').update({
      composed_video_path: storagePath,
      composed_video_url: publicUrl,
      pipeline_status: 'uploading',
    }).eq('id', reel_id)

    return NextResponse.json({ success: true, composed_url: publicUrl })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[instagram/compose] error:', msg)

    await sb.from('instagram_reels').update({
      pipeline_status: 'failed',
      pipeline_error: 'Video compositing failed',
    }).eq('id', reel_id)

    return NextResponse.json({ error: 'Compositing failed. Please try again.' }, { status: 500 })
  } finally {
    // Cleanup /tmp files
    for (const f of [videoPath, outputPath]) {
      try { if (fs.existsSync(f)) fs.unlinkSync(f) } catch {}
    }
  }
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "’")  // replace straight apostrophe with curly to avoid shell escape issues
    .replace(/:/g, '\\:')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/\n/g, ' ')
    .slice(0, 80)  // cap length to prevent overly long filter strings
}
