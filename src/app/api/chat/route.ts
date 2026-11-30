import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { withProfile } from '@/lib/api-utils';
import { respond, type EngineContext, type Proposal } from '@/lib/chat/engine';
import { executeWriteTool, ToolValidationError, type WriteTool } from '@/lib/chat/tools';

/**
 * Chat API — conversations are stored as ChatMessage rows whose JSON
 * `metadata` carries `conversationId` (no schema change required).
 *
 * GET    /api/chat                      → list conversations for the active profile
 * GET    /api/chat?conversationId=…     → messages of one conversation
 * POST   { message, conversationId? }   → send a message (creates a conversation if needed)
 * POST   { action: 'confirm'|'cancel', messageId } → resolve a pending proposal (runs once)
 * DELETE /api/chat?conversationId=…     → delete one conversation
 * DELETE /api/chat?all=true             → delete all chat history of the active profile
 */

type ProposalStatus = 'pending' | 'executed' | 'cancelled' | 'failed';

interface MessageMeta {
  conversationId: string;
  source?: 'llm' | 'rules' | 'database';
  model?: string;
  note?: string;
  links?: { label: string; href: string }[];
  proposal?: Proposal;
  status?: ProposalStatus;
  result?: { message: string; refs: Record<string, string | string[]>; link?: string };
  error?: string;
}

const CONV_ID_RE = /^[a-f0-9-]{36}$/;

function parseMeta(raw: string | null): MessageMeta | null {
  if (!raw) return null;
  try {
    const m = JSON.parse(raw) as MessageMeta;
    return typeof m.conversationId === 'string' ? m : null;
  } catch {
    return null;
  }
}

function serialize(m: { id: string; role: string; content: string; intent: string | null; metadata: string | null; createdAt: Date }) {
  const meta = parseMeta(m.metadata);
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    intent: m.intent,
    createdAt: m.createdAt.toISOString(),
    source: meta?.source ?? null,
    model: meta?.model ?? null,
    note: meta?.note ?? null,
    links: meta?.links ?? [],
    proposal: meta?.proposal ? { title: meta.proposal.title, lines: meta.proposal.lines, tool: meta.proposal.tool } : null,
    status: meta?.status ?? null,
    result: meta?.result ? { message: meta.result.message, link: meta.result.link ?? null } : null,
    error: meta?.error ?? null,
  };
}

const convFilter = (conversationId: string) => ({ contains: `"conversationId":"${conversationId}"` });

async function conversationMessages(profileId: string, conversationId: string) {
  return prisma.chatMessage.findMany({
    where: { profileId, metadata: convFilter(conversationId) },
    orderBy: { createdAt: 'asc' },
  });
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const conversationId = request.nextUrl.searchParams.get('conversationId');
    if (conversationId) {
      if (!CONV_ID_RE.test(conversationId)) return NextResponse.json({ error: 'Invalid conversation id' }, { status: 400 });
      const messages = await conversationMessages(profileId, conversationId);
      return NextResponse.json({ conversationId, messages: messages.map(serialize) });
    }
    const rows = await prisma.chatMessage.findMany({
      where: { profileId },
      orderBy: { createdAt: 'asc' },
      select: { role: true, content: true, metadata: true, createdAt: true },
    });
    const convs = new Map<string, { id: string; title: string; updatedAt: string; messageCount: number }>();
    for (const r of rows) {
      const meta = parseMeta(r.metadata);
      if (!meta) continue;
      const c = convs.get(meta.conversationId) ?? { id: meta.conversationId, title: '', updatedAt: '', messageCount: 0 };
      if (!c.title && r.role === 'user') c.title = r.content.slice(0, 60);
      c.updatedAt = r.createdAt.toISOString();
      c.messageCount += 1;
      convs.set(meta.conversationId, c);
    }
    const conversations = [...convs.values()].map((c) => ({ ...c, title: c.title || 'New conversation' })).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return NextResponse.json({ conversations });
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    // ---- Resolve a pending proposal --------------------------------------------
    if (body.action === 'confirm' || body.action === 'cancel') {
      if (typeof body.messageId !== 'string') return NextResponse.json({ error: 'messageId is required' }, { status: 400 });
      const msg = await prisma.chatMessage.findFirst({ where: { id: body.messageId, profileId, role: 'assistant' } });
      const meta = parseMeta(msg?.metadata ?? null);
      if (!msg || !meta?.proposal) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
      if (meta.status !== 'pending') {
        return NextResponse.json({ error: `This action was already ${meta.status}.` }, { status: 409 });
      }

      if (body.action === 'cancel') {
        meta.status = 'cancelled';
        const updated = await prisma.chatMessage.update({ where: { id: msg.id }, data: { metadata: JSON.stringify(meta) } });
        return NextResponse.json({ message: serialize(updated) });
      }

      // Claim the proposal atomically so a double-click can't run it twice.
      const claimed = await prisma.chatMessage.updateMany({
        where: { id: msg.id, metadata: msg.metadata },
        data: { metadata: JSON.stringify({ ...meta, status: 'executing' }) },
      });
      if (claimed.count === 0) return NextResponse.json({ error: 'This action is already being processed.' }, { status: 409 });

      try {
        const result = await executeWriteTool(profileId, meta.proposal.tool as WriteTool, meta.proposal.args);
        meta.status = 'executed';
        meta.result = { message: result.message, refs: result.refs, link: result.link };
        const updated = await prisma.chatMessage.update({ where: { id: msg.id }, data: { metadata: JSON.stringify(meta) } });
        return NextResponse.json({ message: serialize(updated) });
      } catch (err) {
        const isValidation = err instanceof ToolValidationError;
        meta.status = isValidation ? 'failed' : 'pending';
        meta.error = err instanceof Error ? err.message : 'Failed to save';
        const updated = await prisma.chatMessage.update({ where: { id: msg.id }, data: { metadata: JSON.stringify(meta) } });
        console.error('Chat tool execution failed:', err);
        return NextResponse.json({ error: meta.error, message: serialize(updated) }, { status: isValidation ? 400 : 500 });
      }
    }

    // ---- Send a message ---------------------------------------------------------
    const text = typeof body.message === 'string' ? body.message.trim() : '';
    if (!text) return NextResponse.json({ error: 'Message is empty' }, { status: 400 });
    if (text.length > 2000) return NextResponse.json({ error: 'Message is too long (max 2000 characters)' }, { status: 400 });

    let conversationId = typeof body.conversationId === 'string' ? body.conversationId : '';
    if (conversationId && !CONV_ID_RE.test(conversationId)) return NextResponse.json({ error: 'Invalid conversation id' }, { status: 400 });
    if (!conversationId) conversationId = randomUUID();

    const previous = await conversationMessages(profileId, conversationId);
    const userMsg = await prisma.chatMessage.create({
      data: { profileId, role: 'user', content: text, metadata: JSON.stringify({ conversationId }) },
    });

    // Most recent workout logged in this conversation → enables "the weight was actually …".
    let lastWorkout: EngineContext['lastWorkout'] = null;
    for (const m of [...previous].reverse()) {
      const meta = parseMeta(m.metadata);
      if (meta?.status === 'executed' && meta.proposal && (meta.proposal.tool === 'log_workout' || meta.proposal.tool === 'update_set')) {
        const args = meta.proposal.args as { sets?: { weight: number; reps: number }[]; exerciseName?: string; weight?: number; reps?: number };
        const setIds = (meta.result?.refs.setIds as string[] | undefined) ?? [];
        if (setIds.length === 0) continue;
        const sets = await prisma.workoutSet.findMany({
          where: { id: { in: setIds }, sessionExercise: { session: { profileId } } },
          include: { sessionExercise: { include: { exercise: true } } },
        });
        if (sets.length === 0) continue;
        lastWorkout = { setIds: sets.map((s) => s.id), exerciseName: sets[0].sessionExercise.exercise.name, weight: sets[0].weight, reps: sets[0].reps };
        break;
      }
    }

    const history = previous
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-10)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    try {
      const reply = await respond(profileId, text, { history, lastWorkout, signal: request.signal });
      const meta: MessageMeta = {
        conversationId,
        source: reply.source,
        model: reply.model,
        note: reply.note,
        links: reply.links,
        proposal: reply.proposal,
        status: reply.proposal ? 'pending' : undefined,
      };
      const assistantMsg = await prisma.chatMessage.create({
        data: { profileId, role: 'assistant', content: reply.content, intent: reply.intent, metadata: JSON.stringify(meta) },
      });
      return NextResponse.json({ conversationId, userMessage: serialize(userMsg), assistantMessage: serialize(assistantMsg) });
    } catch (err) {
      if (request.signal.aborted) {
        return NextResponse.json({ conversationId, userMessage: serialize(userMsg), error: 'Generation stopped' }, { status: 499 });
      }
      console.error('Chat error:', err);
      return NextResponse.json(
        { conversationId, userMessage: serialize(userMsg), error: err instanceof Error ? err.message : 'Failed to process message' },
        { status: 500 },
      );
    }
  });
}

export async function DELETE(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const conversationId = request.nextUrl.searchParams.get('conversationId');
    if (request.nextUrl.searchParams.get('all') === 'true') {
      const { count } = await prisma.chatMessage.deleteMany({ where: { profileId } });
      return NextResponse.json({ deleted: count });
    }
    if (!conversationId || !CONV_ID_RE.test(conversationId)) return NextResponse.json({ error: 'conversationId is required' }, { status: 400 });
    const { count } = await prisma.chatMessage.deleteMany({ where: { profileId, metadata: convFilter(conversationId) } });
    return NextResponse.json({ deleted: count });
  });
}
