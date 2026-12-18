import { Suspense } from "react";
import StudyApp from "@/components/StudyApp";

function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl flex-1 p-4">
      <div className="card h-72 animate-pulse" />
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto w-full max-w-2xl px-4 pt-5 pb-2">
        <h1 className="text-xl font-semibold">勉強時間トラッカー</h1>
      </header>
      <Suspense fallback={<Loading />}>
        <StudyApp />
      </Suspense>
    </div>
  );
}
