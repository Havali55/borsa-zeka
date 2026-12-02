import { Suspense } from "react";
import { StockView } from "@/components/stock/stock-view";

export async function generateMetadata({ params }: PageProps<"/hisse/[code]">) {
  const { code } = await params;
  return { title: decodeURIComponent(code).toUpperCase() };
}

async function View({ params }: { params: PageProps<"/hisse/[code]">["params"] }) {
  const { code } = await params;
  return <StockView code={decodeURIComponent(code).toUpperCase()} />;
}

export default function Page({ params }: PageProps<"/hisse/[code]">) {
  return (
    <Suspense fallback={<div className="skeleton mx-auto h-[600px] max-w-[1500px]" />}>
      <View params={params} />
    </Suspense>
  );
}
