import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/auth/logout
 * GET /api/auth/logout
 *
 * Dedicated logout endpoint that reliably clears ALL auth cookies
 * and redirects to the login page.
 *
 * This bypasses the race condition where next-auth's signOut() clears
 * the cookie in the response but the redirect to /login happens before
 * the browser processes the Set-Cookie header, causing the middleware
 * to see a valid session and redirect back to /.
 *
 * By returning a 303 redirect WITH Set-Cookie headers that expire all
 * auth cookies, the browser processes the cookie deletion before
 * following the redirect.
 */

// All possible cookie names used by Auth.js v5 / NextAuth v5
// In production (HTTPS): __Secure- prefix is added
// In development (HTTP): no prefix
const AUTH_COOKIE_NAMES = [
  // Auth.js v5 cookie names (current)
  'authjs.session-token',
  '__Secure-authjs.session-token',
  'authjs.callback-url',
  '__Secure-authjs.callback-url',
  'authjs.csrf-token',
  '__Host-authjs.csrf-token',
  // Legacy next-auth cookie names (in case of version mismatch)
  'next-auth.session-token',
  '__Secure-next-auth.session-token',
  'next-auth.callback-url',
  '__Secure-next-auth.callback-url',
  'next-auth.csrf-token',
  '__Host-next-auth.csrf-token',
  // Custom app cookies
  'trusted_device_token',
]

function handleLogout(request: NextRequest) {
  const loginUrl = new URL('/login', request.url)
  // Preserve any query params (e.g., message=password_changed)
  const { searchParams } = new URL(request.url)
  searchParams.forEach((value, key) => {
    loginUrl.searchParams.set(key, value)
  })
  // Use 303 See Other - tells browser to make a GET request to /login
  const response = NextResponse.redirect(loginUrl, 303)

  // Expire ALL possible auth cookies
  for (const name of AUTH_COOKIE_NAMES) {
    // For __Host- prefixed cookies, path must be '/' and secure must be true
    const isHostPrefixed = name.startsWith('__Host-')
    const isSecurePrefixed = name.startsWith('__Secure-') || isHostPrefixed

    response.cookies.set(name, '', {
      expires: new Date(0),
      maxAge: 0,
      path: '/',
      secure: isSecurePrefixed,
      httpOnly: true,
      sameSite: 'lax',
    })
  }

  return response
}

export async function POST(request: NextRequest) {
  return handleLogout(request)
}

export async function GET(request: NextRequest) {
  return handleLogout(request)
}
