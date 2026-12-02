import { Suspense } from "react";
import { CompareView } from "@/components/compare/compare-view";
import { Skeleton } from "@/components/ui";

export const metadata = { title: "Karşılaştır" };

export default function ComparePage() {
  return (
    <Suspense fallback={<Fallback />}>
      <CompareView />
    </Suspense>
  );
}

function Fallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Karşılaştır</h1>
        <p className="text-sm text-muted">Hisseleri, endeksleri ve döviz/altını aynı başlangıç noktasından kıyasla.</p>
      </div>
      <Skeleton className="h-28" />
      <Skeleton className="h-[400px]" />
    </div>
  );
}
