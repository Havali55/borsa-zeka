import { Suspense } from "react";
import { BacktestView } from "@/components/backtest/backtest-view";
import { Skeleton } from "@/components/ui";

export const metadata = { title: "Strateji testi" };

export default function BacktestPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <BacktestView />
    </Suspense>
  );
}

function Fallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Strateji testi</h1>
        <p className="text-sm text-muted">Bir stratejiyi geçmiş fiyatlarda çalıştır, al-tut ile dürüstçe kıyasla.</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Skeleton className="h-[520px]" />
        <Skeleton className="h-[520px]" />
      </div>
    </div>
  );
}
