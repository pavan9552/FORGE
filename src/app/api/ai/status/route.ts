import { NextResponse } from 'next/server';
import { getAIStatus } from '@/lib/ai/ollama';

/** Real-time status of the local AI runtime (Ollama). Never cached. */
export async function GET() {
  const status = await getAIStatus();
  return NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });
}
