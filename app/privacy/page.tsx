/* eslint-disable react/no-unescaped-entities */
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy — Snip-Z',
  description: 'Privacy Policy for Snip-Z AI Video Creation Studio.',
}

const EFFECTIVE_DATE = 'April 21, 2025'
const CONTACT_EMAIL  = 'privacy@snip-z.com'
const APP_URL        = 'https://snip-z.com'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Nav */}
      <header className="border-b sticky top-0 z-50" style={{ borderColor: 'var(--border)', background: 'rgba(6,6,10,0.9)', backdropFilter: 'blur(20px)' }}>
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#7C3AED,#6366F1)' }}>
              <Sparkles size={13} className="text-white" />
            </div>
            <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Snip-Z</span>
          </Link>
          <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Use</Link>
            <Link href="/auth" className="hover:text-white transition-colors">Sign in</Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#8B5CF6' }}>Legal</p>
          <h1 className="text-3xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Privacy Policy</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Effective date: {EFFECTIVE_DATE}</p>
        </div>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>

          {/* Intro */}
          <section>
            <p>
              Snip-Z ("<strong style={{ color: 'var(--text-primary)' }}>we</strong>", "<strong style={{ color: 'var(--text-primary)' }}>us</strong>", or "<strong style={{ color: 'var(--text-primary)' }}>our</strong>") operates the website <a href={APP_URL} className="underline" style={{ color: '#8B5CF6' }}>snip-z.com</a> and the Snip-Z AI video creation platform (the "<strong style={{ color: 'var(--text-primary)' }}>Service</strong>"). This Privacy Policy explains what information we collect, how we use it, and your rights regarding it.
            </p>
            <p className="mt-3">
              Snip-Z acts as an <strong style={{ color: 'var(--text-primary)' }}>intermediary platform</strong>. We connect your account to third-party AI services (ElevenLabs, HeyGen) and publishing platforms (YouTube). We do not independently process, store, or sell your video or audio content — that is handled directly by those third-party providers under their own privacy policies.
            </p>
          </section>

          <Divider />

          {/* 1 */}
          <Section title="1. Information We Collect">
            <SubHeading>Account Information</SubHeading>
            <p>When you register, we collect your <strong style={{ color: 'var(--text-primary)' }}>email address</strong>, display name, and content niche preference. This is stored securely in our database (Supabase).</p>

            <SubHeading>YouTube OAuth Tokens</SubHeading>
            <p>When you connect your YouTube channel, Google provides us with an OAuth access token and refresh token. We store these tokens in encrypted form solely to upload videos to your YouTube channel on your behalf. We do not use these tokens for any other purpose.</p>
            <p className="mt-2">
              Your use of YouTube via Snip-Z is subject to the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>YouTube Terms of Service</a> and <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>Google Privacy Policy</a>. You can revoke Snip-Z's access to your YouTube account at any time via <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>Google Security Settings</a>.
            </p>

            <SubHeading>Usage & Schedule Data</SubHeading>
            <p>We store your publishing schedule, selected voice/avatar preferences, and video pipeline status (topics, script metadata, video URLs). We do not store raw audio or video files — these are stored and served directly by ElevenLabs and HeyGen.</p>

            <SubHeading>Payment Information</SubHeading>
            <p>Payments are processed entirely by <strong style={{ color: 'var(--text-primary)' }}>Stripe</strong>. We never see, store, or have access to your card number, bank details, or any raw payment data. Stripe's handling of your payment data is governed by the <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>Stripe Privacy Policy</a>.</p>

            <SubHeading>Automatically Collected Data</SubHeading>
            <p>We may collect basic server logs (IP address, browser type, pages visited) for security, debugging, and service improvement. We do not use third-party analytics trackers.</p>
          </Section>

          <Divider />

          {/* 2 */}
          <Section title="2. How We Use Your Information">
            <ul className="space-y-2 list-disc list-inside">
              <li>To create and manage your account</li>
              <li>To automate AI video creation on your behalf using your selected settings</li>
              <li>To upload finished videos to your connected YouTube channel</li>
              <li>To process subscription payments via Stripe</li>
              <li>To send transactional emails (account verification, billing receipts)</li>
              <li>To improve service reliability and fix technical issues</li>
            </ul>
            <p className="mt-3">We do not sell, rent, or trade your personal information to third parties for marketing purposes.</p>
          </Section>

          <Divider />

          {/* 3 */}
          <Section title="3. Third-Party Services">
            <p className="mb-4">Snip-Z integrates with the following third-party service providers. When you use our platform, your content is processed by these services under their respective terms and privacy policies. <strong style={{ color: 'var(--text-primary)' }}>We are not responsible for how these third parties collect, store, or use your data.</strong></p>

            <div className="space-y-4">
              <ThirdParty
                name="ElevenLabs"
                role="AI voice synthesis — converts your scripts into audio voiceovers"
                link="https://elevenlabs.io/privacy"
                linkLabel="ElevenLabs Privacy Policy"
                note="Your script text is sent to ElevenLabs to generate audio. ElevenLabs may process and store this data per their own policy."
              />
              <ThirdParty
                name="HeyGen"
                role="AI avatar video generation — renders video using AI avatars"
                link="https://www.heygen.com/privacy"
                linkLabel="HeyGen Privacy Policy"
                note="Your script and audio are sent to HeyGen to render avatar videos. HeyGen processes and temporarily stores this content per their own policy."
              />
              <ThirdParty
                name="YouTube / Google"
                role="Video publishing platform — uploads finished videos to your channel"
                link="https://policies.google.com/privacy"
                linkLabel="Google Privacy Policy"
                note="Snip-Z uses YouTube API Services. By connecting your YouTube account, you agree to Google's Terms of Service and Privacy Policy."
              />
              <ThirdParty
                name="Stripe"
                role="Payment processing — handles all subscription billing"
                link="https://stripe.com/privacy"
                linkLabel="Stripe Privacy Policy"
                note="Snip-Z never stores payment card data. All billing is handled directly and securely by Stripe."
              />
              <ThirdParty
                name="Supabase"
                role="Database and file storage — stores your account data and generated file URLs"
                link="https://supabase.com/privacy"
                linkLabel="Supabase Privacy Policy"
                note="Your account information, OAuth tokens, schedule settings, and video metadata are stored in Supabase-hosted databases on infrastructure in your selected region."
              />
              <ThirdParty
                name="Anthropic (Claude)"
                role="AI script and research generation"
                link="https://www.anthropic.com/privacy"
                linkLabel="Anthropic Privacy Policy"
                note="Your topic and niche inputs are sent to Anthropic's API to generate video scripts and research. Anthropic processes this data per their own policy."
              />
            </div>
          </Section>

          <Divider />

          {/* 4 */}
          <Section title="4. Audio and Video Data">
            <p>
              <strong style={{ color: 'var(--text-primary)' }}>Snip-Z does not collect, store, or retain your audio or video files.</strong> All audio generation (ElevenLabs) and video rendering (HeyGen) occurs on those providers' infrastructure. We only receive and store the public URL of the finished video file.
            </p>
            <p className="mt-3">
              We are not responsible for any audio or video data processed, stored, or retained by ElevenLabs or HeyGen. Please review their privacy policies for details on their data retention and deletion practices.
            </p>
          </Section>

          <Divider />

          {/* 5 */}
          <Section title="5. Data Retention">
            <p>We retain your account data for as long as your account is active. If you delete your account, we permanently delete your profile, schedule, OAuth tokens, and video records from our database within 30 days. Note that data processed by third-party services (ElevenLabs, HeyGen, Stripe) is subject to their own retention policies.</p>
          </Section>

          <Divider />

          {/* 6 */}
          <Section title="6. Your Rights">
            <ul className="space-y-2 list-disc list-inside">
              <li><strong style={{ color: 'var(--text-primary)' }}>Access & Portability</strong> — You can request a copy of the personal data we hold about you.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Correction</strong> — You can update your profile information directly in Settings.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Deletion</strong> — You can delete your account from Settings → Account → Delete my account.</li>
              <li><strong style={{ color: 'var(--text-primary)' }}>Revoke YouTube access</strong> — You can disconnect your YouTube channel at any time from <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>Google Security Settings</a>.</li>
            </ul>
            <p className="mt-3">To exercise any of these rights, email us at <a href={`mailto:${CONTACT_EMAIL}`} className="underline" style={{ color: '#8B5CF6' }}>{CONTACT_EMAIL}</a>.</p>
          </Section>

          <Divider />

          {/* 7 */}
          <Section title="7. Security">
            <p>We use industry-standard security measures including HTTPS encryption, secure OAuth token storage, and role-based access controls. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.</p>
          </Section>

          <Divider />

          {/* 8 */}
          <Section title="8. Children's Privacy">
            <p>Snip-Z is not directed at children under 13. We do not knowingly collect personal information from children. If you believe a child has provided us with personal information, contact us at <a href={`mailto:${CONTACT_EMAIL}`} className="underline" style={{ color: '#8B5CF6' }}>{CONTACT_EMAIL}</a> and we will delete it.</p>
          </Section>

          <Divider />

          {/* 9 */}
          <Section title="9. Changes to This Policy">
            <p>We may update this Privacy Policy from time to time. We will notify you of material changes by email or via an in-app notice. Continued use of the Service after changes take effect constitutes your acceptance of the updated policy.</p>
          </Section>

          <Divider />

          {/* 10 */}
          <Section title="10. Contact">
            <p>If you have any questions about this Privacy Policy, contact us at:</p>
            <div className="mt-3 p-4 rounded-xl" style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)' }}>
              <p style={{ color: 'var(--text-primary)' }}>Snip-Z</p>
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline" style={{ color: '#8B5CF6' }}>{CONTACT_EMAIL}</a>
              <p className="mt-1">{APP_URL}</p>
            </div>
          </Section>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-20 py-8" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-3xl mx-auto px-6 flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
          <span>© {new Date().getFullYear()} Snip-Z. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Use</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm font-semibold mt-5 mb-2" style={{ color: 'var(--text-primary)' }}>{children}</h3>
}

function Divider() {
  return <hr style={{ borderColor: 'var(--border)' }} />
}

function ThirdParty({ name, role, link, linkLabel, note }: {
  name: string; role: string; link: string; linkLabel: string; note: string
}) {
  return (
    <div className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold text-sm mb-0.5" style={{ color: 'var(--text-primary)' }}>{name}</p>
          <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>{role}</p>
          <p className="text-xs">{note}</p>
        </div>
        <a href={link} target="_blank" rel="noopener noreferrer"
          className="flex-shrink-0 text-xs underline whitespace-nowrap"
          style={{ color: '#8B5CF6' }}>
          {linkLabel} ↗
        </a>
      </div>
    </div>
  )
}
