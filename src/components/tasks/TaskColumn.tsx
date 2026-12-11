import { TASK_STATUS_LABELS, type Task, type TaskInput, type TaskStatus } from "@/lib/tasks/types";
import { TaskCard } from "./TaskCard";

const ACCENT_CLASS_NAMES: Record<TaskStatus, string> = {
  todo: "bg-zinc-400",
  in_progress: "bg-blue-500",
  done: "bg-emerald-500",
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

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-xl bg-zinc-100 p-3 dark:bg-zinc-900/60"
    >
      <div className="flex items-center gap-2 px-1">
        <span aria-hidden="true" className={`size-2.5 rounded-full ${ACCENT_CLASS_NAMES[status]}`} />
        <h2 id={headingId} className="font-semibold text-zinc-800 dark:text-zinc-200">
          {TASK_STATUS_LABELS[status]}
        </h2>
        <span className="ml-auto text-xs text-zinc-500">{tasks.length}件</span>
      </div>

      {tasks.length === 0 ? (
        <p className="px-1 py-6 text-center text-sm text-zinc-500">タスクはありません</p>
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
