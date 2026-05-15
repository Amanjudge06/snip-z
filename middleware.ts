import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  // All routes that require a logged-in session
  const protectedRoutes = ['/dashboard', '/settings', '/onboarding', '/instagram']
  const isProtected = protectedRoutes.some(r => pathname.startsWith(r))

  // Not logged in → send to /auth
  if (isProtected && !user) {
    return NextResponse.redirect(new URL('/auth', request.url))
  }

  // Logged-in user on /auth → figure out where to send them
  if (pathname === '/auth' && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_complete')
      .eq('id', user.id)
      .single()
    const dest = profile?.onboarding_complete ? '/dashboard' : '/onboarding'
    return NextResponse.redirect(new URL(dest, request.url))
  }

  // Onboarding completeness guard for all protected pages
  if (user && isProtected) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_complete')
      .eq('id', user.id)
      .single()

    const isComplete = profile?.onboarding_complete === true

    // Hasn't finished onboarding → must complete it before using the app
    if (!isComplete && !pathname.startsWith('/onboarding')) {
      return NextResponse.redirect(new URL('/onboarding', request.url))
    }

    // Already finished onboarding → don't let them back to /onboarding
    if (isComplete && pathname.startsWith('/onboarding')) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
}
