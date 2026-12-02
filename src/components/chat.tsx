"use client";
import { ArrowUp, Check, ChevronDown, Globe, Loader2, RotateCcw, Square, Wrench, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { usePortfolio, useWatchlist } from "@/lib/store";

type ToolStep = { id: string; name: string; label: string; input: unknown; status: "run" | "ok" | "err"; summary?: string };
type Part = { kind: "text"; text: string } | { kind: "tools"; steps: ToolStep[] };
export interface ChatMsg {
  role: "user" | "assistant";
  content: string; // düz metin (API'ye geri gönderilen)
  parts?: Part[];
  thinking?: string;
  error?: string;
  pending?: boolean;
}

const STORAGE = "bz:chat";

export function useChat(opts: { symbol?: string; persist?: boolean } = {}) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const { positions } = usePortfolio();
  const { list: watchlist } = useWatchlist();

  useEffect(() => {
    if (!opts.persist) return;
    try {
      const raw = sessionStorage.getItem(STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- oturumdan geri yükleme
      if (raw) setMessages(JSON.parse(raw));
    } catch {}
  }, [opts.persist]);
  useEffect(() => {
    if (opts.persist && !busy) sessionStorage.setItem(STORAGE, JSON.stringify(messages.slice(-30)));
  }, [messages, busy, opts.persist]);

  const update = (fn: (m: ChatMsg) => ChatMsg) =>
    setMessages((ms) => {
      const copy = [...ms];
      copy[copy.length - 1] = fn(copy[copy.length - 1]);
      return copy;
    });

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const history = [...messages.filter((m) => !m.error && m.content), { role: "user" as const, content: q }];
    setMessages((ms) => [...ms, { role: "user", content: q }, { role: "assistant", content: "", parts: [], pending: true }]);
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, content: m.content })),
          context: { symbol: opts.symbol, watchlist, portfolio: positions.map((p) => ({ symbol: p.symbol, quantity: p.quantity, cost: p.cost })) },
        }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `Hata ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          update((m) => apply(m, ev));
        }
      }
    } catch (e) {
      const err = e as Error;
      if (err.name !== "AbortError") update((m) => ({ ...m, error: err.message }));
    } finally {
      update((m) => ({ ...m, pending: false }));
      setBusy(false);
      abortRef.current = null;
    }
  }

  return {
    messages,
    busy,
    send,
    stop: () => abortRef.current?.abort(),
    reset: () => {
      abortRef.current?.abort();
      setMessages([]);
    },
  };
}

function apply(m: ChatMsg, ev: { type: string; [k: string]: unknown }): ChatMsg {
  const parts = [...(m.parts ?? [])];
  const lastPart = parts.at(-1);
  switch (ev.type) {
    case "text": {
      const t = ev.text as string;
      if (lastPart?.kind === "text") parts[parts.length - 1] = { kind: "text", text: lastPart.text + t };
      else if (t) parts.push({ kind: "text", text: t });
      return { ...m, parts, content: m.content + t };
    }
    case "thinking":
      return { ...m, thinking: (m.thinking ?? "") + (ev.text as string) };
    case "tool_start": {
      const step: ToolStep = { id: ev.id as string, name: ev.name as string, label: ev.label as string, input: ev.input, status: "run" };
      if (lastPart?.kind === "tools") parts[parts.length - 1] = { kind: "tools", steps: [...lastPart.steps.filter((s) => s.id !== step.id), step] };
      else parts.push({ kind: "tools", steps: [step] });
      return { ...m, parts };
    }
    case "tool_end": {
      const id = ev.id as string;
      const isQuery = id.endsWith(":q");
      const realId = isQuery ? id.slice(0, -2) : id;
      return {
        ...m,
        parts: parts.map((p) =>
          p.kind === "tools"
            ? {
                ...p,
                steps: p.steps.map((s) =>
                  s.id === realId
                    ? isQuery
                      ? { ...s, label: `${s.label} ${ev.summary ?? ""}` }
                      : { ...s, status: ev.ok ? "ok" : "err", summary: (ev.summary as string) ?? s.summary }
                    : s,
                ),
              }
            : p,
        ),
      };
    }
    case "reset_turn": {
      // Sunucu turu yeniden deniyor: bu turda akan son metin parçasını geri al
      const lastText = parts.at(-1);
      if (lastText?.kind === "text") {
        parts.pop();
        return { ...m, parts, content: m.content.slice(0, Math.max(0, m.content.length - lastText.text.length)) };
      }
      return m;
    }
    case "error":
      return { ...m, error: ev.message as string };
    default:
      return m;
  }
}

function describeInput(input: unknown): string {
  if (!input || typeof input !== "object") return "";
  const o = input as Record<string, unknown>;
  if (typeof o.symbol === "string") return o.symbol.toUpperCase();
  if (Array.isArray(o.symbols)) return (o.symbols as string[]).join(", ");
  if (o.sector) return String(o.sector);
  return "";
}

function ToolSteps({ steps }: { steps: ToolStep[] }) {
  return (
    <div className="my-2 flex flex-wrap gap-1.5">
      {steps.map((s) => (
        <span key={s.id} className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-ink/70 px-2 py-1 text-xs text-muted ring-1 ring-line">
          {s.status === "run" ? <Loader2 className="size-3 animate-spin text-saffron" /> : s.status === "ok" ? <Check className="size-3 text-up" /> : <X className="size-3 text-down" />}
          {s.name === "web_search" ? <Globe className="size-3" /> : <Wrench className="size-3" />}
          <span className="truncate">
            {s.label}
            {describeInput(s.input) && <span className="text-text"> · {describeInput(s.input)}</span>}
            {s.summary && s.status !== "run" && <span className="text-faint"> — {s.summary}</span>}
          </span>
        </span>
      ))}
    </div>
  );
}

export function Markdown({ text }: { text: string }) {
  return (
    <div className="prose-ai">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target={href?.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

export function ChatMessages({ messages, compact = false }: { messages: ChatMsg[]; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-panel-2 px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
            {m.content}
          </div>
        ) : (
          <div key={i} className="min-w-0">
            {m.thinking && <Thinking text={m.thinking} active={!!m.pending && !(m.parts ?? []).some((p) => p.kind === "text" && p.text.trim())} />}
            {(m.parts ?? []).map((p, j) => (p.kind === "tools" ? <ToolSteps key={j} steps={p.steps} /> : <Markdown key={j} text={p.text} />))}
            {m.pending && !(m.parts ?? []).length && !m.thinking && (
              <div className="flex items-center gap-2 text-sm text-muted">
                <Loader2 className="size-4 animate-spin text-saffron" /> Analist veriyi topluyor…
              </div>
            )}
            {m.error && <div className={`mt-2 rounded-lg border border-down/40 bg-down/10 px-3 py-2 text-sm text-down ${compact ? "" : "max-w-[78ch]"}`}>{m.error}</div>}
          </div>
        ),
      )}
    </div>
  );
}

function Thinking({ text, active }: { text: string; active: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-2">
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 text-xs text-faint hover:text-muted" aria-expanded={open}>
        {active ? <Loader2 className="size-3 animate-spin" /> : <ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />}
        {active ? "Düşünüyor…" : "Düşünce özeti"}
      </button>
      {open && <div className="mt-1.5 border-l-2 border-line pl-3 text-xs leading-relaxed whitespace-pre-wrap text-faint">{text}</div>}
    </div>
  );
}

export function ChatInput({ onSend, busy, onStop, onReset, placeholder, autoFocus }: { onSend: (t: string) => void; busy: boolean; onStop: () => void; onReset?: () => void; placeholder?: string; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text]);
  const submit = () => {
    if (!text.trim() || busy) return;
    onSend(text);
    setText("");
  };
  return (
    <div className="flex items-end gap-2 rounded-2xl bg-panel p-2 ring-1 ring-line focus-within:ring-saffron/60">
      {onReset && (
        <button onClick={onReset} title="Yeni sohbet" aria-label="Yeni sohbet" className="mb-0.5 rounded-lg p-2 text-faint hover:bg-panel-2 hover:text-text">
          <RotateCcw className="size-4" />
        </button>
      )}
      <textarea
        ref={ref}
        rows={1}
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder ?? "Bir hisse, sektör ya da strateji hakkında sor…"}
        aria-label="Analiste soru"
        className="max-h-[180px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-faint"
      />
      {busy ? (
        <button onClick={onStop} aria-label="Durdur" className="mb-0.5 rounded-xl bg-panel-2 p-2.5 text-text hover:bg-line">
          <Square className="size-4" />
        </button>
      ) : (
        <button onClick={submit} disabled={!text.trim()} aria-label="Gönder" className="mb-0.5 rounded-xl bg-saffron p-2.5 text-ink transition-opacity disabled:opacity-30">
          <ArrowUp className="size-4" />
        </button>
      )}
    </div>
  );
}
