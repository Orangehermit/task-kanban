import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_CARD_COUNTS = [3, 2, 1];

/** タスクの読み込み中に、ボードの形をなぞって表示するプレースホルダー。 */
export function TaskBoardSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">読み込み中…</span>
      <Skeleton aria-hidden="true" className="h-52 rounded-xl" />
      <div aria-hidden="true" className="grid items-start gap-4 md:grid-cols-3">
        {SKELETON_CARD_COUNTS.map((cardCount, columnIndex) => (
          <div key={columnIndex} className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-3">
            <Skeleton className="h-5 w-24" />
            {Array.from({ length: cardCount }, (_, cardIndex) => (
              <Skeleton key={cardIndex} className="h-16 rounded-xl bg-card" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
