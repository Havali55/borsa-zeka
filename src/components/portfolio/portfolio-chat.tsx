"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { ChatInput, ChatMessages, useChat } from "@/components/chat";

const FIRST = "Portföyümü analiz et: risk, çeşitlendirme, zayıf halkalar ve somut iyileştirme önerileri ver.";

export function PortfolioChat({ onClose }: { onClose: () => void }) {
  const { messages, busy, send, stop, reset } = useChat({ persist: false });
  const started = useRef(false);
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  useEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    sendRef.current(FIRST);
  }, []);

  return (
    <section className="panel p-4 sm:p-5" aria-label="Yapay zekâ portföy değerlendirmesi">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[15px] font-semibold">Analistin portföy değerlendirmesi</h2>
        <button
          onClick={() => {
            stop();
            onClose();
          }}
          aria-label="Paneli kapat"
          className="rounded-md p-1.5 text-faint hover:bg-panel-2 hover:text-text"
        >
          <X className="size-4" />
        </button>
      </div>
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 80;
        }}
        className="max-h-[620px] overflow-y-auto pr-1"
      >
        <ChatMessages messages={messages} compact />
      </div>
      <div className="mt-4">
        <ChatInput
          onSend={send}
          busy={busy}
          onStop={stop}
          onReset={reset}
          placeholder="Değerlendirmeyle ilgili bir şey sor…"
        />
      </div>
    </section>
  );
}
