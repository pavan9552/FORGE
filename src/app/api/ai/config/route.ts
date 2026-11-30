import { NextRequest, NextResponse } from 'next/server';
import { getAIConfig, saveAIConfig } from '@/lib/ai/ollama';

export async function GET() {
  return NextResponse.json(await getAIConfig());
}

export async function PUT(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  try {
    const config = await saveAIConfig({
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
      model: body.model === null ? null : typeof body.model === 'string' ? body.model : undefined,
      baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
      timeoutMs: typeof body.timeoutMs === 'number' ? body.timeoutMs : undefined,
    });
    return NextResponse.json(config);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to save' }, { status: 400 });
  }
}
