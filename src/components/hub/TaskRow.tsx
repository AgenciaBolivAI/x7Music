'use client';

import { CheckSquare } from 'lucide-react';
import type { HubTask } from '@/api/hubApi';
import { useHub, DueChip } from './ui';

export default function TaskRow({ task, onToggle, showAssignee }: { task: HubTask; onToggle: (t: HubTask) => void; showAssignee?: boolean }) {
  const { h } = useHub();
  const done = task.status === 'done';
  const sub = [task.description, task.project?.title, showAssignee && task.assignee ? `${task.assignee.firstName ?? ''} ${task.assignee.lastName ?? ''}`.trim() : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="flex items-center gap-4 py-3.5">
      <button
        onClick={() => onToggle(task)}
        aria-label={done ? h('tasks.markOpen') : h('tasks.markDone')}
        className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
          done ? 'bg-brand-red border-brand-red text-white' : 'border-slate-300 hover:border-brand-red'
        }`}
      >
        {done && <CheckSquare size={14} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`font-semibold text-[15px] ${done ? 'line-through text-brand-gray-muted' : 'text-white'}`}>{task.title}</p>
        {sub && <p className="text-sm text-brand-gray-muted truncate">{sub}</p>}
      </div>
      {task.category && <span className="chip chip-gray hidden sm:inline-flex">{task.category}</span>}
      <DueChip due={task.dueDate} done={done} />
    </div>
  );
}
