import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { addSecurityHeaders } from '@/lib/security/headers'
import { debugLog } from '@/lib/debug-logger'

const isProtectedRoute = createRouteMatcher(['/dashboard(.*)', '/pitch(.*)'])

export default clerkMiddleware(async (auth, req) => {
    const { userId, redirectToSignIn } = await auth()
    debugLog(`[Middleware] Request for ${req.nextUrl.pathname}`, { userId });

    if (!userId && isProtectedRoute(req)) {
        return redirectToSignIn()
    }

    // Restore security headers
    const response = NextResponse.next()
    return addSecurityHeaders(response)
})

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Always run for API routes
        '/(api|trpc)(.*)',
    ],
}