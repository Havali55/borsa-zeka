"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { ChatInput, ChatMessages, useChat } from "@/components/chat";
import { AnalystSidebar } from "./sidebar";
import { Suggestions } from "./suggestions";

export function AnalystView() {
  const { messages, busy, send, stop, reset } = useChat({ persist: true });
  const stick = useRef(true);

  // Kullanıcı sayfanın altına yakınsa yeni içerikle birlikte aşağı kaydır
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      stick.current = window.innerHeight + window.scrollY >= doc.scrollHeight - 140;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!messages.length || !stick.current) return;
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [messages]);

  const ask = (text: string) => {
    stick.current = true;
    send(text);
  };

  const empty = messages.length === 0;

  return (
    <div className="mx-auto grid max-w-[1180px] gap-8 xl:grid-cols-[minmax(0,1fr)_240px]">
      <Suspense fallback={null}>
        <AutoAsk onAsk={ask} />
      </Suspense>

      <div className="mx-auto flex w-full max-w-[780px] min-w-0 flex-col">
        <header className="mb-6">
          <h1 className="font-display text-2xl font-bold">Yapay Zekâ Analist</h1>
          <p className="mt-1 text-sm text-muted">Canlı BIST verisiyle çalışan, kendi araçlarını kullanıp kaynak gösteren analist.</p>
        </header>

        <div className="flex-1 pb-6">{empty ? <Suggestions onPick={ask} /> : <ChatMessages messages={messages} />}</div>

        <div className="sticky bottom-[58px] z-10 -mx-1 bg-ink px-1 pt-2 pb-3 lg:bottom-0">
          <ChatInput
            onSend={ask}
            busy={busy}
            onStop={stop}
            onReset={empty ? undefined : reset}
            autoFocus
            placeholder="Bir hisse, sektör, strateji ya da portföyün hakkında sor…"
          />
          <p className="mt-1.5 px-1 text-[11px] text-faint">Enter ile gönder, Shift+Enter ile yeni satır. Yanıtlar yatırım tavsiyesi değildir.</p>
        </div>
      </div>

      <AnalystSidebar onAsk={ask} />
    </div>
  );
}

/** ?q=... ile gelen soruyu bir kez gönderir, sonra adresten kaldırır */
function AutoAsk({ onAsk }: { onAsk: (q: string) => void }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const done = useRef(false);
  const askRef = useRef(onAsk);
  useEffect(() => {
    askRef.current = onAsk;
  });
  const q = params.get("q")?.trim();

  useEffect(() => {
    if (!q || done.current) return;
    done.current = true;
    // Oturumdan geri yüklenen mesajlar yerleştikten sonra gönder
    // (StrictMode'daki çift çalıştırmada zamanlayıcı iptal edilmez; ref tekrarı engeller)
    setTimeout(() => askRef.current(q), 0);
    router.replace(path, { scroll: false });
  }, [q, router, path]);
  return null;
}
