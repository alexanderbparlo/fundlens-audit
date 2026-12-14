import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { MissingApiKeyError } from '@/lib/anthropic/client'

export function handleAnthropicError(error: unknown): NextResponse {
  // BYOK: a missing caller key is a client error, not a service failure.
  if (error instanceof MissingApiKeyError) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 401 }
    )
  }

  // An invalid/expired user key surfaces as a 401 from Anthropic — translate it
  // into actionable guidance rather than a raw "AI service error".
  if (error instanceof Anthropic.AuthenticationError) {
    return NextResponse.json(
      { success: false, error: 'Your Anthropic API key was rejected. Check the key and try again.' },
      { status: 401 }
    )
  }

  if (error instanceof Anthropic.APIConnectionError) {
    console.error('[Anthropic] Connection error:', error.message)
    return NextResponse.json(
      { success: false, error: 'Connection to AI service failed. Please try again.' },
      { status: 503 }
    )
  }

  if (error instanceof Anthropic.RateLimitError) {
    console.error('[Anthropic] Rate limit:', error.message)
    return NextResponse.json(
      { success: false, error: 'AI service rate limit reached. Please wait a moment.' },
      { status: 429 }
    )
  }

  if (error instanceof Anthropic.APIError) {
    console.error('[Anthropic] API error:', error.status, error.message)
    return NextResponse.json(
      { success: false, error: `AI service error: ${error.message}` },
      { status: error.status ?? 500 }
    )
  }

  const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
  console.error('[Anthropic] Unexpected error:', error)
  return NextResponse.json(
    { success: false, error: message },
    { status: 500 }
  )
}
