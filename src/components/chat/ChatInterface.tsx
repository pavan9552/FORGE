'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  Check,
  CircleAlert,
  Cpu,
  Database,
  History,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  source: 'llm' | 'rules' | 'database' | null;
  model: string | null;
  note: string | null;
  links: { label: string; href: string }[];
  proposal: { title: string; lines: string[]; tool: string } | null;
  status: 'pending' | 'executing' | 'executed' | 'cancelled' | 'failed' | null;
  result: { message: string; link: string | null } | null;
  error: string | null;
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
}

interface AIStatus {
  enabled: boolean;
  reachable: boolean;
  activeModel: string | null;
  error: string | null;
}

const STORAGE_KEY = 'forge.chat.conversationId';

const SUGGESTIONS = [
  'What should I train today?',
  'Analyze my workout progress',
  'I did bench press 3 sets of 8 at 60 kg',
  'I ate 2 bananas and 250 ml milk',
  'How many calories should I eat?',
  'Explain progressive overload',
];

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

// ---------------------------------------------------------------------------
// Minimal, safe Markdown renderer (bold, italics, code, lists, internal links)
// ---------------------------------------------------------------------------

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyPrefix}-${i++}`;
    if (tok.startsWith('**')) out.push(<strong key={k} className="font-semibold text-white">{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={k} className="rounded bg-white/10 px-1 py-0.5 text-[0.85em]">{tok.slice(1, -1)}</code>);
    else out.push(<em key={k} className="text-white/80">{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function Markdown({ text }: { text: string }) {
  const blocks = useMemo(() => {
    const lines = text.split('\n');
    const result: { type: 'p' | 'ul' | 'h'; lines: string[] }[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        result.push({ type: 'p', lines: [] });
        continue;
      }
      const bullet = /^[-•*]\s+(.*)$/.exec(trimmed);
      const heading = /^#{1,4}\s+(.*)$/.exec(trimmed);
      const prev = result[result.length - 1];
      if (bullet) {
        if (prev?.type === 'ul') prev.lines.push(bullet[1]);
        else result.push({ type: 'ul', lines: [bullet[1]] });
      } else if (heading) {
        result.push({ type: 'h', lines: [heading[1]] });
      } else if (prev?.type === 'p' && prev.lines.length > 0) {
        prev.lines.push(trimmed);
      } else {
        result.push({ type: 'p', lines: [trimmed] });
      }
    }
    return result.filter((b) => b.lines.length > 0);
  }, [text]);

  return (
    <div className="space-y-2 break-words text-[15px] leading-relaxed">
      {blocks.map((b, bi) =>
        b.type === 'ul' ? (
          <ul key={bi} className="space-y-1 pl-1">
            {b.lines.map((l, li) => (
              <li key={li} className="flex gap-2">
                <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-current opacity-50" />
                <span className="min-w-0">{renderInline(l, `${bi}-${li}`)}</span>
              </li>
            ))}
          </ul>
        ) : b.type === 'h' ? (
          <p key={bi} className="font-semibold text-white">{renderInline(b.lines[0], `${bi}`)}</p>
        ) : (
          <p key={bi}>
            {b.lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderInline(l, `${bi}-${li}`)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

function SourceBadge({ message }: { message: ChatMessage }) {
  if (!message.source) return null;
  const map = {
    llm: { icon: Sparkles, label: message.model ? `Local AI · ${message.model}` : 'Local AI' },
    rules: { icon: Cpu, label: 'Built-in rules' },
    database: { icon: Database, label: 'From your data' },
  } as const;
  const { icon: Icon, label } = map[message.source];
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/40">
      <Icon className="h-3 w-3" /> {label}
    </span>
  );
}

function ProposalCard({
  message,
  busy,
  onConfirm,
  onCancel,
}: {
  message: ChatMessage;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const p = message.proposal!;
  const status = message.status;
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.08] bg-black/20" data-testid="proposal-card">
      <div className="border-b border-white/[0.06] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white/50">{p.title}</div>
      <ul className="space-y-1 px-3 py-2.5 text-sm text-white/80">
        {p.lines.map((l, i) => (
          <li key={i} className="break-words">
            {renderInline(l, `pl-${i}`)}
          </li>
        ))}
      </ul>
      <div className="border-t border-white/[0.06] px-3 py-2">
        {status === 'pending' || status === 'failed' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent-green px-3 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              {status === 'failed' ? 'Try again' : 'Confirm'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="inline-flex h-8 items-center rounded-lg px-3 text-sm text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            >
              Cancel
            </button>
            {message.error && <span className="w-full text-sm text-red-400">{message.error}</span>}
          </div>
        ) : status === 'executed' && message.result ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#5fd99a]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" /> <span className="text-white/85">{renderInline(message.result.message, 'res')}</span>
            </span>
            {message.result.link && (
              <Link href={message.result.link} className="text-accent-green underline-offset-2 hover:underline">
                View
              </Link>
            )}
          </div>
        ) : status === 'executing' ? (
          <span className="inline-flex items-center gap-1.5 text-sm text-white/60">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
          </span>
        ) : (
          <span className="text-sm text-white/45">Cancelled — nothing was saved.</span>
        )}
      </div>
    </div>
  );
}

function useSpeechInput(onText: (t: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor() as {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    };
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(' ');
      if (text) onText(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setSupported(true);
  }, [onText]);

  const toggle = () => {
    if (!recRef.current) return;
    if (listening) recRef.current.stop();
    else {
      recRef.current.start();
      setListening(true);
    }
  };
  return { supported, listening, toggle };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<{ text: string; error: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingConv, setLoadingConv] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [ai, setAi] = useState<AIStatus | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const appendVoice = useCallback((t: string) => setInput((prev) => (prev ? `${prev} ${t}` : t)), []);
  const speech = useSpeechInput(appendVoice);

  const loadConversations = useCallback(async () => {
    try {
      const data = await readJson<{ conversations: Conversation[] }>(await fetch('/api/chat', { cache: 'no-store' }));
      setConversations(data.conversations);
      return data.conversations;
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load conversations');
      return [];
    }
  }, []);

  const openConversation = useCallback(async (id: string | null) => {
    abortRef.current?.abort();
    setSendError(null);
    setShowHistory(false);
    setConversationId(id);
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
    if (!id) {
      setMessages([]);
      return;
    }
    setLoadingConv(true);
    try {
      const data = await readJson<{ messages: ChatMessage[] }>(await fetch(`/api/chat?conversationId=${id}`, { cache: 'no-store' }));
      setMessages(data.messages);
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load conversation');
    } finally {
      setLoadingConv(false);
    }
  }, []);

  // Initial load: conversations, last open conversation, AI status.
  useEffect(() => {
    (async () => {
      const list = await loadConversations();
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && list.some((c) => c.id === saved)) openConversation(saved);
    })();
    fetch('/api/ai/status', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s: AIStatus) => setAi(s))
      .catch(() => setAi({ enabled: false, reachable: false, activeModel: null, error: 'Could not check AI status' }));
  }, [loadConversations, openConversation]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const send = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || sending) return;
      setSendError(null);
      setInput('');
      const optimistic: ChatMessage = {
        id: `local-${Date.now()}`,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
        source: null,
        model: null,
        note: null,
        links: [],
        proposal: null,
        status: null,
        result: null,
        error: null,
      };
      setMessages((prev) => [...prev, optimistic]);
      setSending(true);
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message: text, conversationId }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => ({}))) as {
          conversationId?: string;
          userMessage?: ChatMessage;
          assistantMessage?: ChatMessage;
          error?: string;
        };
        if (data.conversationId && data.conversationId !== conversationId) {
          setConversationId(data.conversationId);
          localStorage.setItem(STORAGE_KEY, data.conversationId);
        }
        setMessages((prev) => {
          const without = prev.filter((m) => m.id !== optimistic.id);
          return [...without, ...(data.userMessage ? [data.userMessage] : [optimistic]), ...(data.assistantMessage ? [data.assistantMessage] : [])];
        });
        if (!res.ok || !data.assistantMessage) throw new Error(data.error || `Request failed (${res.status})`);
        loadConversations();
      } catch (e) {
        if (controller.signal.aborted) {
          setSendError({ text, error: 'Stopped.' });
        } else {
          setSendError({ text, error: e instanceof Error ? e.message : 'Failed to send' });
        }
      } finally {
        setSending(false);
        abortRef.current = null;
        inputRef.current?.focus();
      }
    },
    [conversationId, input, loadConversations, sending],
  );

  const stop = () => abortRef.current?.abort();

  const resolveProposal = async (msg: ChatMessage, action: 'confirm' | 'cancel') => {
    setBusyId(msg.id);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, messageId: msg.id }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: ChatMessage; error?: string };
      if (data.message) setMessages((prev) => prev.map((m) => (m.id === msg.id ? data.message! : m)));
      else if (!res.ok) setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, error: data.error ?? 'Failed' } : m)));
    } catch (e) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, error: e instanceof Error ? e.message : 'Network error' } : m)));
    } finally {
      setBusyId(null);
    }
  };

  const deleteConversation = async (id: string) => {
    if (!window.confirm('Delete this conversation? This cannot be undone.')) return;
    try {
      await readJson(await fetch(`/api/chat?conversationId=${id}`, { method: 'DELETE' }));
      if (id === conversationId) openConversation(null);
      loadConversations();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to delete');
    }
  };

  const aiLabel = !ai
    ? 'Checking AI…'
    : ai.enabled && ai.reachable && ai.activeModel
      ? `Local AI: ${ai.activeModel}`
      : 'Rules mode — local AI offline';
  const aiReady = !!ai && ai.enabled && ai.reachable && !!ai.activeModel;

  const historyPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 p-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-white/45">Conversations</span>
        <button
          type="button"
          onClick={() => openConversation(null)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/[0.1] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <Plus className="h-3.5 w-3.5" /> New chat
        </button>
      </div>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {conversations.length === 0 && <li className="px-2 py-6 text-center text-sm text-white/40">No conversations yet.</li>}
        {conversations.map((c) => (
          <li key={c.id} className="group relative">
            <button
              type="button"
              onClick={() => openConversation(c.id)}
              className={cn(
                'w-full rounded-lg py-2 pl-3 pr-9 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30',
                c.id === conversationId ? 'bg-white/[0.08] text-white' : 'text-white/70 hover:bg-white/[0.04] hover:text-white',
              )}
            >
              <span className="block truncate text-sm">{c.title}</span>
              <span className="block text-[11px] text-white/35">{new Date(c.updatedAt).toLocaleDateString()}</span>
            </button>
            <button
              type="button"
              onClick={() => deleteConversation(c.id)}
              aria-label={`Delete conversation ${c.title}`}
              className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-white/35 opacity-100 transition hover:bg-white/[0.08] hover:text-red-400 focus:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f1013]">
      {/* Desktop conversation list */}
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.06] md:block">{historyPanel}</aside>

      {/* Mobile conversation drawer */}
      {showHistory && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Conversations">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setShowHistory(false)} />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-xs border-r border-white/[0.08] bg-[#121317] pt-[env(safe-area-inset-top)]">
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              aria-label="Close conversations"
              className="absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.06]"
            >
              <X className="h-4 w-4" />
            </button>
            {historyPanel}
          </div>
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5 sm:px-4">
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            aria-label="Show conversations"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.06] md:hidden"
          >
            <History className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold text-white">FORGE Assistant</h1>
          </div>
          <Link
            href="/settings#local-ai"
            title={ai?.error ?? undefined}
            data-testid="ai-status"
            className={cn(
              'inline-flex max-w-[55%] items-center gap-1.5 truncate rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
              aiReady ? 'bg-accent-green/[0.12] text-accent-green' : 'bg-white/[0.06] text-white/60 hover:text-white',
            )}
          >
            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', aiReady ? 'bg-accent-green' : 'bg-amber-400')} />
            <span className="truncate">{aiLabel}</span>
          </Link>
          <button
            type="button"
            onClick={() => openConversation(null)}
            aria-label="New chat"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/[0.06] md:hidden"
          >
            <Plus className="h-4 w-4" />
          </button>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6" aria-live="polite">
          {loadError && (
            <div className="mx-auto mb-3 flex max-w-2xl items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {loadError}
            </div>
          )}
          {loadingConv ? (
            <div className="flex h-full items-center justify-center text-white/40">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-5 text-center">
              <div>
                <p className="text-xl font-semibold text-white">How can I help?</p>
                <p className="mt-1 text-sm text-white/50">
                  Log training and food in plain English, or ask about your progress. Anything that saves data asks you to confirm first.
                </p>
              </div>
              <div className="grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-left text-sm text-white/75 transition-colors hover:bg-white/[0.05] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-4">
              {messages.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-accent-green/[0.14] px-3.5 py-2.5 text-[15px] leading-relaxed text-white">
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex flex-col items-start gap-1.5" data-testid="assistant-message">
                    <div className="w-full max-w-[92%] rounded-2xl rounded-bl-md bg-white/[0.04] px-3.5 py-2.5 text-white/85">
                      <Markdown text={m.content} />
                      {m.links.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {m.links.map((l) => (
                            <Link key={l.href} href={l.href} className="inline-flex h-8 items-center rounded-lg bg-white/[0.06] px-3 text-sm text-white transition-colors hover:bg-white/[0.1]">
                              {l.label}
                            </Link>
                          ))}
                        </div>
                      )}
                      {m.proposal && (
                        <ProposalCard
                          message={m}
                          busy={busyId === m.id}
                          onConfirm={() => resolveProposal(m, 'confirm')}
                          onCancel={() => resolveProposal(m, 'cancel')}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
                      <SourceBadge message={m} />
                      {m.note && <span className="text-[11px] text-white/35">{m.note}</span>}
                    </div>
                  </div>
                ),
              )}
              {sending && (
                <div className="flex items-center gap-2 px-1 text-sm text-white/45">
                  <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
                </div>
              )}
              {sendError && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.08] px-3 py-2 text-sm text-red-300" role="alert">
                  <CircleAlert className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1">{sendError.error}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const t = sendError.text;
                      setMessages((prev) => (prev[prev.length - 1]?.role === 'user' && prev[prev.length - 1].content === t ? prev.slice(0, -1) : prev));
                      send(t);
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-white/[0.08] px-2 text-xs text-white hover:bg-white/[0.12]"
                  >
                    <RotateCcw className="h-3 w-3" /> Retry
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="border-t border-white/[0.06] p-2.5 sm:p-3"
        >
          <div className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-1.5 focus-within:border-accent-green/40">
            {speech.supported && (
              <button
                type="button"
                onClick={speech.toggle}
                aria-label={speech.listening ? 'Stop voice input' : 'Voice input'}
                className={cn(
                  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                  speech.listening ? 'bg-red-500/20 text-red-400' : 'text-white/55 hover:bg-white/[0.06] hover:text-white',
                )}
              >
                {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Message FORGE…"
              aria-label="Message"
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-5 text-white placeholder:text-white/35 focus:outline-none"
              style={{ height: 'auto' }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = 'auto';
                el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
              }}
            />
            {sending ? (
              <button
                type="button"
                onClick={stop}
                aria-label="Stop generating"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-black transition-opacity hover:opacity-90"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-green text-black transition-opacity hover:opacity-90 disabled:bg-white/[0.08] disabled:text-white/30"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="mx-auto mt-1.5 max-w-2xl px-2 text-[11px] text-white/30">Enter to send · Shift+Enter for a new line</p>
        </form>
      </section>
    </div>
  );
}

export default ChatInterface;
