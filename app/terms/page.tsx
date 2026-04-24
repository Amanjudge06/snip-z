/* eslint-disable react/no-unescaped-entities */
import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Use — Snip-Z',
  description: 'Terms of Use for Snip-Z AI Video Creation Studio.',
}

const EFFECTIVE_DATE = 'April 21, 2025'
const CONTACT_EMAIL  = 'legal@snip-z.com'
const APP_URL        = 'https://snip-z.com'

export default function TermsPage() {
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
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/auth" className="hover:text-white transition-colors">Sign in</Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: '#8B5CF6' }}>Legal</p>
          <h1 className="text-3xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Terms of Use</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Effective date: {EFFECTIVE_DATE}</p>
        </div>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>

          {/* Intro */}
          <section>
            <p>
              These Terms of Use ("<strong style={{ color: 'var(--text-primary)' }}>Terms</strong>") govern your access to and use of the Snip-Z platform, available at <a href={APP_URL} className="underline" style={{ color: '#8B5CF6' }}>snip-z.com</a>, operated by Snip-Z ("<strong style={{ color: 'var(--text-primary)' }}>we</strong>", "<strong style={{ color: 'var(--text-primary)' }}>us</strong>", or "<strong style={{ color: 'var(--text-primary)' }}>our</strong>").
            </p>
            <p className="mt-3">
              By creating an account or using the Service, you agree to these Terms. If you do not agree, do not use Snip-Z.
            </p>
          </section>

          <Divider />

          {/* 1 */}
          <Section title="1. Description of Service">
            <p>
              Snip-Z is an AI-powered video automation platform. It acts as an <strong style={{ color: 'var(--text-primary)' }}>intermediary</strong> that connects to third-party AI services (ElevenLabs for voice, HeyGen for video, Anthropic for scripts) and publishing platforms (YouTube) to automate the creation and publishing of short-form videos on your behalf.
            </p>
            <p className="mt-3">
              Snip-Z does not itself generate or host audio or video files. All media generation and storage occurs on third-party infrastructure. We coordinate the workflow and store the resulting metadata and public URLs.
            </p>
          </Section>

          <Divider />

          {/* 2 */}
          <Section title="2. Eligibility">
            <p>You must be at least 13 years old to use Snip-Z. By using the Service, you confirm that you meet this requirement. If you are using Snip-Z on behalf of a business, you confirm you have authority to bind that business to these Terms.</p>
          </Section>

          <Divider />

          {/* 3 */}
          <Section title="3. Your Account">
            <p>You are responsible for maintaining the confidentiality of your account credentials. You are responsible for all activity that occurs under your account. Notify us immediately at <a href={`mailto:${CONTACT_EMAIL}`} className="underline" style={{ color: '#8B5CF6' }}>{CONTACT_EMAIL}</a> if you believe your account has been compromised.</p>
          </Section>

          <Divider />

          {/* 4 */}
          <Section title="4. YouTube API Services">
            <p>
              Snip-Z uses the <strong style={{ color: 'var(--text-primary)' }}>YouTube API Services</strong> to upload videos to your connected YouTube channel. By connecting your YouTube account and using this feature, you agree to:
            </p>
            <ul className="mt-3 space-y-2 list-disc list-inside">
              <li>The <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>YouTube Terms of Service</a></li>
              <li>The <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>Google Privacy Policy</a></li>
            </ul>
            <p className="mt-3">
              You can revoke Snip-Z's access to your YouTube account at any time by visiting <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#8B5CF6' }}>Google Security Settings</a>. Revoking access will prevent Snip-Z from uploading future videos but will not delete videos already uploaded.
            </p>
            <p className="mt-3">
              You are solely responsible for ensuring that all content published to YouTube through Snip-Z complies with YouTube's Community Guidelines, copyright policies, and advertiser-friendly content guidelines.
            </p>
          </Section>

          <Divider />

          {/* 5 */}
          <Section title="5. Third-Party Services">
            <p className="mb-4">
              Snip-Z integrates with third-party providers. Your use of these services through our platform is subject to their respective terms. We are not a party to those agreements and are not responsible for those services.
            </p>
            <div className="space-y-3">
              {[
                { name: 'ElevenLabs', desc: 'Voice synthesis', link: 'https://elevenlabs.io/terms', label: 'Terms' },
                { name: 'HeyGen',     desc: 'Avatar video generation', link: 'https://www.heygen.com/terms', label: 'Terms' },
                { name: 'Stripe',     desc: 'Payment processing', link: 'https://stripe.com/legal/ssa', label: 'Terms' },
                { name: 'Supabase',   desc: 'Database & storage', link: 'https://supabase.com/terms', label: 'Terms' },
                { name: 'Anthropic',  desc: 'AI script generation', link: 'https://www.anthropic.com/legal/consumer-terms', label: 'Terms' },
              ].map(s => (
                <div key={s.name} className="flex items-center justify-between px-4 py-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                  <div>
                    <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{s.name}</span>
                    <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{s.desc}</span>
                  </div>
                  <a href={s.link} target="_blank" rel="noopener noreferrer"
                    className="text-xs underline" style={{ color: '#8B5CF6' }}>{s.label} ↗</a>
                </div>
              ))}
            </div>
          </Section>

          <Divider />

          {/* 6 */}
          <Section title="6. User Content & Responsibilities">
            <p>You retain ownership of any content you create using Snip-Z. By using the Service, you grant us a limited, non-exclusive licence to process, transmit, and publish your content solely as necessary to provide the Service (e.g., sending your script to ElevenLabs, submitting the rendered video to YouTube).</p>
            <p className="mt-3">You are solely responsible for ensuring that the content you create and publish through Snip-Z:</p>
            <ul className="mt-2 space-y-2 list-disc list-inside">
              <li>Does not infringe any third-party intellectual property rights</li>
              <li>Is not defamatory, harassing, or unlawful</li>
              <li>Complies with YouTube's Terms of Service and Community Guidelines</li>
              <li>Complies with all applicable laws in your jurisdiction</li>
            </ul>
          </Section>

          <Divider />

          {/* 7 */}
          <Section title="7. Prohibited Uses">
            <p>You may not use Snip-Z to:</p>
            <ul className="mt-2 space-y-2 list-disc list-inside">
              <li>Create or distribute spam, misleading content, or misinformation</li>
              <li>Generate content that infringes copyright or trademark rights</li>
              <li>Produce content that is harmful, abusive, discriminatory, or illegal</li>
              <li>Circumvent YouTube's monetisation or spam policies</li>
              <li>Reverse-engineer, scrape, or exploit the Snip-Z platform or its APIs</li>
              <li>Share your account with others or resell access to the Service</li>
            </ul>
          </Section>

          <Divider />

          {/* 8 */}
          <Section title="8. Payments & Subscriptions">
            <p>
              Paid subscriptions are billed through <strong style={{ color: 'var(--text-primary)' }}>Stripe</strong>. By subscribing, you authorise Stripe to charge your payment method on a recurring basis per your selected plan. Subscriptions renew automatically unless cancelled before the renewal date.
            </p>
            <p className="mt-3">
              Refunds are handled on a case-by-case basis. Contact <a href={`mailto:${CONTACT_EMAIL}`} className="underline" style={{ color: '#8B5CF6' }}>{CONTACT_EMAIL}</a> within 7 days of a charge if you believe you were billed in error.
            </p>
          </Section>

          <Divider />

          {/* 9 */}
          <Section title="9. Disclaimer of Warranties">
            <p>
              THE SERVICE IS PROVIDED "<strong style={{ color: 'var(--text-primary)' }}>AS IS</strong>" AND "<strong style={{ color: 'var(--text-primary)' }}>AS AVAILABLE</strong>" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR THAT AI-GENERATED CONTENT WILL MEET YOUR EXPECTATIONS.
            </p>
            <p className="mt-3">
              We are not responsible for the quality, accuracy, legality, or fitness for purpose of content generated by ElevenLabs, HeyGen, or Anthropic's AI systems.
            </p>
          </Section>

          <Divider />

          {/* 10 */}
          <Section title="10. Limitation of Liability">
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, SNIP-Z SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF DATA, LOSS OF REVENUE, OR LOSS OF PROFITS, ARISING FROM YOUR USE OF THE SERVICE OR ANY THIRD-PARTY SERVICE INTEGRATED WITH SNIP-Z.
            </p>
            <p className="mt-3">
              WE ARE NOT RESPONSIBLE FOR:
            </p>
            <ul className="mt-2 space-y-2 list-disc list-inside">
              <li>Any audio or video data processed or stored by ElevenLabs or HeyGen</li>
              <li>YouTube content strikes, demonetisation, or account suspensions</li>
              <li>Payment disputes handled by Stripe</li>
              <li>Downtime or data loss caused by third-party providers</li>
              <li>Any AI-generated content that is inaccurate, offensive, or legally problematic</li>
            </ul>
            <p className="mt-3">
              OUR TOTAL LIABILITY TO YOU FOR ALL CLAIMS ARISING FROM THE USE OF THE SERVICE SHALL NOT EXCEED THE AMOUNT YOU PAID TO SNIP-Z IN THE 3 MONTHS PRECEDING THE CLAIM.
            </p>
          </Section>

          <Divider />

          {/* 11 */}
          <Section title="11. Termination">
            <p>We may suspend or terminate your account at any time if you violate these Terms or if we determine (in our sole discretion) that your use of the Service poses a risk to other users or third-party platforms.</p>
            <p className="mt-3">You may delete your account at any time from Settings → Account → Delete my account. Upon deletion, your data will be permanently removed per our <Link href="/privacy" className="underline" style={{ color: '#8B5CF6' }}>Privacy Policy</Link>.</p>
          </Section>

          <Divider />

          {/* 12 */}
          <Section title="12. Changes to These Terms">
            <p>We may update these Terms from time to time. We will notify you of material changes via email or an in-app notice at least 14 days before they take effect. Continued use of the Service after changes take effect constitutes your acceptance.</p>
          </Section>

          <Divider />

          {/* 13 */}
          <Section title="13. Governing Law">
            <p>These Terms are governed by the laws of your applicable jurisdiction. Any disputes shall be resolved through good-faith negotiation. If unresolved, disputes will be subject to binding arbitration or the courts of competent jurisdiction.</p>
          </Section>

          <Divider />

          {/* 14 */}
          <Section title="14. Contact">
            <p>For legal enquiries, contact us at:</p>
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

function Divider() {
  return <hr style={{ borderColor: 'var(--border)' }} />
}
