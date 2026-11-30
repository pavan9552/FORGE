import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/ai/ollama';

/** Runs a tiny real inference against the local model and reports the result. */
export async function POST(request: NextRequest) {
  const started = Date.now();
  try {
    const result = await chatCompletion(
      [
        { role: 'system', content: 'You are a connectivity test. Reply with exactly: FORGE OK' },
        { role: 'user', content: 'Test' },
      ],
      { signal: request.signal, timeoutMs: 120_000 },
    );
    return NextResponse.json({ ok: true, model: result.model, reply: result.text.slice(0, 200), latencyMs: result.durationMs });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err), latencyMs: Date.now() - started },
      { status: 503 },
    );
  }
}
