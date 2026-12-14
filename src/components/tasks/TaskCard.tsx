"use client";

import { useState } from "react";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Task, TaskInput } from "@/lib/tasks/types";
import { TaskForm } from "./TaskForm";

type TaskCardProps = {
  task: Task;
  /** タスクを更新する。失敗したときはエラーメッセージ、成功したときは null を返す。 */
  onUpdate: (id: string, input: TaskInput) => Promise<string | null>;
  onRequestDelete: (task: Task) => void;
};

/** カンバンの1枚のカード。表示と編集を切り替える。 */
export function TaskCard({ task, onUpdate, onRequestDelete }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <Card size="sm" className="shadow-md ring-2 ring-ring/40">
        <CardContent>
          <TaskForm
            label={`${task.title}を編集`}
            initialValues={{
              title: task.title,
              description: task.description,
              status: task.status,
            }}
            submitLabel="保存"
            pendingLabel="保存中…"
            onSubmit={async (input) => {
              const error = await onUpdate(task.id, input);
              if (error === null) setIsEditing(false);
              return error;
            }}
            onCancel={() => setIsEditing(false)}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      size="sm"
      className="shadow-xs transition-shadow hover:shadow-md hover:ring-foreground/15"
    >
      <CardHeader>
        <CardTitle>
          <h3 className="break-words">{task.title}</h3>
        </CardTitle>
        {task.description && (
          <CardDescription className="line-clamp-6 whitespace-pre-wrap break-words">
            {task.description}
          </CardDescription>
        )}
        <CardAction className="-mt-1 -mr-1 flex gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${task.title}を編集`}
            title="編集"
            onClick={() => setIsEditing(true)}
            className="text-muted-foreground"
          >
            <PencilIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${task.title}を削除`}
            title="削除"
            onClick={() => onRequestDelete(task)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2Icon />
          </Button>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
