import type { LucideIcon } from "lucide-react";
import { CircleCheckIcon, CircleDashedIcon, InboxIcon, TimerIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TASK_STATUS_LABELS, type Task, type TaskInput, type TaskStatus } from "@/lib/tasks/types";
import { TaskCard } from "./TaskCard";

/** 列の見出しに添えるアイコンと色。ステータスを色だけで区別しないよう、形も変える。 */
const STATUS_STYLES: Record<TaskStatus, { icon: LucideIcon; className: string }> = {
  todo: { icon: CircleDashedIcon, className: "text-muted-foreground" },
  in_progress: { icon: TimerIcon, className: "text-blue-600 dark:text-blue-400" },
  done: { icon: CircleCheckIcon, className: "text-emerald-600 dark:text-emerald-400" },
};

type TaskColumnProps = {
  status: TaskStatus;
  tasks: Task[];
  onUpdate: (id: string, input: TaskInput) => Promise<string | null>;
  onRequestDelete: (task: Task) => void;
};

/** 1つのステータスに属するタスクを並べる列。 */
export function TaskColumn({ status, tasks, onUpdate, onRequestDelete }: TaskColumnProps) {
  const headingId = `column-${status}`;
  const { icon: StatusIcon, className: iconClassName } = STATUS_STYLES[status];

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-3 ring-1 ring-foreground/5"
    >
      <div className="flex items-center gap-2 px-1 pt-1">
        <StatusIcon aria-hidden="true" className={`size-4 ${iconClassName}`} />
        <h2 id={headingId} className="font-heading text-sm font-semibold">
          {TASK_STATUS_LABELS[status]}
        </h2>
        <Badge variant="outline" className="ml-auto bg-background tabular-nums">
          {tasks.length}件
        </Badge>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-foreground/10 px-4 py-10 text-muted-foreground">
          <InboxIcon aria-hidden="true" className="size-5 opacity-60" />
          <p className="text-sm">タスクはありません</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard task={task} onUpdate={onUpdate} onRequestDelete={onRequestDelete} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
