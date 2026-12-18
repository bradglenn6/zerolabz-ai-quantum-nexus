import { useState, type FormEvent } from 'react';
import { CheckCircle2, Circle, Flag, Plus, Target, Trash2 } from 'lucide-react';
import { PERSONAL_WORKSPACE_STORAGE_KEY } from '../lib/workspaceContext';

type TaskStatus = 'todo' | 'in-progress' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';
type TaskArea = 'coding' | 'research' | 'systems' | 'unigas' | 'personal';

interface WorkspaceTask {
  id: string;
  title: string;
  area: TaskArea;
  skill: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  createdAt: string;
  completedAt?: string;
}

interface Milestone {
  id: string;
  title: string;
  metric: string;
  current: number;
  target: number;
  evidence: string;
  createdAt: string;
}

interface WorkspaceData {
  tasks: WorkspaceTask[];
  milestones: Milestone[];
}

interface WorkspaceState {
  data: WorkspaceData;
  error?: string;
}

const EMPTY_WORKSPACE: WorkspaceData = { tasks: [], milestones: [] };

function isWorkspaceData(value: unknown): value is WorkspaceData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<WorkspaceData>;
  return (
    Array.isArray(data.tasks) &&
    data.tasks.every(
      (task) =>
        task &&
        typeof task.id === 'string' &&
        typeof task.title === 'string' &&
        ['coding', 'research', 'systems', 'unigas', 'personal'].includes(task.area) &&
        typeof task.skill === 'string' &&
        ['low', 'medium', 'high'].includes(task.priority) &&
        typeof task.dueDate === 'string' &&
        ['todo', 'in-progress', 'done'].includes(task.status) &&
        typeof task.createdAt === 'string' &&
        (task.completedAt === undefined || typeof task.completedAt === 'string')
    ) &&
    Array.isArray(data.milestones) &&
    data.milestones.every(
      (milestone) =>
        milestone &&
        typeof milestone.id === 'string' &&
        typeof milestone.title === 'string' &&
        typeof milestone.metric === 'string' &&
        typeof milestone.current === 'number' &&
        Number.isFinite(milestone.current) &&
        typeof milestone.target === 'number' &&
        Number.isFinite(milestone.target) &&
        milestone.target > 0 &&
        typeof milestone.evidence === 'string' &&
        typeof milestone.createdAt === 'string'
    )
  );
}

function loadWorkspace(): WorkspaceState {
  try {
    const stored = window.localStorage.getItem(PERSONAL_WORKSPACE_STORAGE_KEY);
    if (!stored) return { data: EMPTY_WORKSPACE };

    const parsed: unknown = JSON.parse(stored);
    if (!isWorkspaceData(parsed)) {
      return {
        data: EMPTY_WORKSPACE,
        error: 'Saved workspace data is invalid. Editing is disabled so the stored data is not overwritten.',
      };
    }
    return { data: parsed };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown storage error';
    return {
      data: EMPTY_WORKSPACE,
      error: `Could not read the browser workspace: ${detail}`,
    };
  }
}

function formatDate(date: string): string {
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T12:00:00`) : new Date(date);
  return parsedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function TaskWorkspace() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadWorkspace);
  const [notice, setNotice] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskArea, setTaskArea] = useState<TaskArea>('coding');
  const [taskSkill, setTaskSkill] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneMetric, setMilestoneMetric] = useState('');
  const [milestoneCurrent, setMilestoneCurrent] = useState('');
  const [milestoneTarget, setMilestoneTarget] = useState('');
  const [milestoneEvidence, setMilestoneEvidence] = useState('');

  const { tasks, milestones } = workspace.data;
  const completedTasks = tasks.filter((task) => task.status === 'done');
  const achievedMilestones = milestones.filter((milestone) => milestone.current >= milestone.target);
  const visibleTasks = tasks.filter((task) => statusFilter === 'all' || task.status === statusFilter);
  const isReadOnly = Boolean(workspace.error);

  const saveWorkspace = (nextData: WorkspaceData): boolean => {
    if (isReadOnly) return false;
    try {
      window.localStorage.setItem(PERSONAL_WORKSPACE_STORAGE_KEY, JSON.stringify(nextData));
      setWorkspace({ data: nextData });
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown storage error';
      setWorkspace((previous) => ({
        ...previous,
        error: `Could not save the browser workspace: ${detail}`,
      }));
      return false;
    }
  };

  const addTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;

    const task: WorkspaceTask = {
      id: crypto.randomUUID(),
      title,
      area: taskArea,
      skill: taskSkill.trim(),
      priority: taskPriority,
      dueDate: taskDueDate,
      status: 'todo',
      createdAt: new Date().toISOString(),
    };
    if (!saveWorkspace({ ...workspace.data, tasks: [task, ...tasks] })) return;
    setTaskTitle('');
    setTaskSkill('');
    setTaskDueDate('');
    setNotice(`Task added: ${title}`);
  };

  const changeTaskStatus = (task: WorkspaceTask, status: TaskStatus) => {
    const completedAt =
      status === 'done'
        ? task.status === 'done'
          ? task.completedAt
          : new Date().toISOString()
        : undefined;
    const updatedTasks = tasks.map((item) =>
      item.id === task.id ? { ...item, status, completedAt } : item
    );
    if (!saveWorkspace({ ...workspace.data, tasks: updatedTasks })) return;
    if (status === 'done' && task.status !== 'done') {
      const recognition = task.skill
        ? ` You listed ${task.skill} as a skill used on this work.`
        : '';
      setNotice(`Nice work completing “${task.title}”. It is now recorded in your accomplishment history.${recognition}`);
    } else {
      setNotice(`Task updated: ${task.title}`);
    }
  };

  const addMilestone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = milestoneTitle.trim();
    const metric = milestoneMetric.trim();
    const current = Number(milestoneCurrent);
    const target = Number(milestoneTarget);
    if (!title || !metric || !Number.isFinite(current) || !Number.isFinite(target) || current < 0 || target <= 0) {
      return;
    }

    const milestone: Milestone = {
      id: crypto.randomUUID(),
      title,
      metric,
      current,
      target,
      evidence: milestoneEvidence.trim(),
      createdAt: new Date().toISOString(),
    };
    if (!saveWorkspace({ ...workspace.data, milestones: [milestone, ...milestones] })) return;
    setMilestoneTitle('');
    setMilestoneMetric('');
    setMilestoneCurrent('');
    setMilestoneTarget('');
    setMilestoneEvidence('');
    setNotice(
      current >= target
        ? `Benchmark reached: “${title}” — ${current} / ${target} ${metric}.`
        : `Milestone added: ${title}`
    );
  };

  const updateMilestoneProgress = (milestone: Milestone, rawValue: string) => {
    if (rawValue === '') {
      saveWorkspace({
        ...workspace.data,
        milestones: milestones.map((item) =>
          item.id === milestone.id ? { ...item, current: 0 } : item
        ),
      });
      return;
    }
    const current = Number(rawValue);
    if (!Number.isFinite(current) || current < 0) return;
    const updatedMilestones = milestones.map((item) =>
      item.id === milestone.id ? { ...item, current } : item
    );
    const saved = saveWorkspace({ ...workspace.data, milestones: updatedMilestones });
    if (!saved) return;
    if (milestone.current < milestone.target && current >= milestone.target) {
      setNotice(`Benchmark reached: “${milestone.title}” — ${current} / ${milestone.target} ${milestone.metric}.`);
    }
  };

  const removeTask = (task: WorkspaceTask) => {
    if (!saveWorkspace({ ...workspace.data, tasks: tasks.filter((item) => item.id !== task.id) })) return;
    setNotice(`Task removed: ${task.title}`);
  };

  const removeMilestone = (milestone: Milestone) => {
    if (!saveWorkspace({
      ...workspace.data,
      milestones: milestones.filter((item) => item.id !== milestone.id),
    })) return;
    setNotice(`Milestone removed: ${milestone.title}`);
  };

  return (
    <div className="space-y-6 p-6 text-slate-100">
      <section
        style={{ backgroundColor: '#0A0E17' }}
        className="rounded-xl border border-teal-500/30 p-5 shadow-lg"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-teal-400">
              Personal workspace // progress you can verify
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-50">Your work, made visible.</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Plan work, track measurable benchmarks, and keep a record of what you complete.
              Recognition is tied to what you record—not guessed activity.
            </p>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-[11px] text-slate-300">
            LOCAL ONLY · AUTOMATIONS OFF
          </div>
        </div>
      </section>

      {workspace.error && (
        <div role="alert" className="rounded-xl border border-red-500/60 bg-red-950/40 p-4 text-sm text-red-200">
          {workspace.error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-teal-500/40 bg-teal-950/30 px-4 py-3 text-sm text-teal-200">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div style={{ backgroundColor: '#0A0E17' }} className="rounded-xl border border-slate-800 p-4">
          <p className="font-mono text-xs uppercase text-slate-400">Open tasks</p>
          <p className="mt-2 text-3xl font-semibold">{tasks.filter((task) => task.status !== 'done').length}</p>
        </div>
        <div style={{ backgroundColor: '#0A0E17' }} className="rounded-xl border border-slate-800 p-4">
          <p className="font-mono text-xs uppercase text-slate-400">Completed work</p>
          <p className="mt-2 text-3xl font-semibold text-teal-300">{completedTasks.length}</p>
          <p className="mt-1 text-xs text-slate-500">Explicitly marked complete</p>
        </div>
        <div style={{ backgroundColor: '#0A0E17' }} className="rounded-xl border border-slate-800 p-4">
          <p className="font-mono text-xs uppercase text-slate-400">Benchmarks reached</p>
          <p className="mt-2 text-3xl font-semibold text-cyan-300">{achievedMilestones.length}</p>
          <p className="mt-1 text-xs text-slate-500">Based on recorded values and targets</p>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section style={{ backgroundColor: '#0A0E17' }} className="rounded-xl border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-teal-400" />
              <h2 className="font-semibold">Task board</h2>
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | TaskStatus)}
              aria-label="Filter tasks by status"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
            >
              <option value="all">All statuses</option>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="done">Completed</option>
            </select>
          </div>

          <form onSubmit={addTask} className="grid gap-3 border-b border-slate-800 p-5 md:grid-cols-2">
            <input
              value={taskTitle}
              onChange={(event) => setTaskTitle(event.target.value)}
              required
              maxLength={180}
              disabled={isReadOnly}
              placeholder="What needs to get done?"
              aria-label="Task title"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 md:col-span-2"
            />
            <select
              value={taskArea}
              onChange={(event) => setTaskArea(event.target.value as TaskArea)}
              disabled={isReadOnly}
              aria-label="Task area"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
            >
              <option value="coding">Coding</option>
              <option value="research">Research</option>
              <option value="systems">ZeroLabz systems</option>
              <option value="unigas">UniGas</option>
              <option value="personal">Personal</option>
            </select>
            <select
              value={taskPriority}
              onChange={(event) => setTaskPriority(event.target.value as TaskPriority)}
              disabled={isReadOnly}
              aria-label="Task priority"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <input
              value={taskSkill}
              onChange={(event) => setTaskSkill(event.target.value)}
              maxLength={100}
              disabled={isReadOnly}
              placeholder="Skill area (optional)"
              aria-label="Skill area"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
            />
            <input
              type="date"
              value={taskDueDate}
              onChange={(event) => setTaskDueDate(event.target.value)}
              disabled={isReadOnly}
              aria-label="Task due date"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
            />
            <button
              type="submit"
              disabled={isReadOnly || !taskTitle.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50 md:col-span-2"
            >
              <Plus className="h-4 w-4" /> Add task
            </button>
          </form>

          <div className="divide-y divide-slate-800/80">
            {visibleTasks.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                {tasks.length === 0 ? 'Add a task to start your work record.' : 'No tasks match this status.'}
              </p>
            ) : (
              visibleTasks.map((task) => (
                <article key={task.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-start gap-3">
                    {task.status === 'done' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-400" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                    )}
                    <div className="min-w-0">
                      <h3 className={`break-words text-sm font-medium ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-100'}`}>
                        {task.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="capitalize">{task.area}</span>
                        <span className="capitalize">{task.priority} priority</span>
                        {task.dueDate && <span>Due {formatDate(task.dueDate)}</span>}
                        {task.skill && <span className="text-cyan-300">Skill: {task.skill}</span>}
                        {task.completedAt && <span>Completed {formatDate(task.completedAt)}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={task.status}
                      onChange={(event) => changeTaskStatus(task, event.target.value as TaskStatus)}
                      disabled={isReadOnly}
                      aria-label={`Status for ${task.title}`}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
                    >
                      <option value="todo">To do</option>
                      <option value="in-progress">In progress</option>
                      <option value="done">Completed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeTask(task)}
                      disabled={isReadOnly}
                      aria-label={`Remove ${task.title}`}
                      className="rounded-md p-2 text-slate-500 hover:bg-red-950/50 hover:text-red-300 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section style={{ backgroundColor: '#0A0E17' }} className="rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 border-b border-slate-800 p-5">
            <Target className="h-5 w-5 text-cyan-300" />
            <h2 className="font-semibold">Benchmarks & milestones</h2>
          </div>

          <form onSubmit={addMilestone} className="space-y-3 border-b border-slate-800 p-5">
            <input
              value={milestoneTitle}
              onChange={(event) => setMilestoneTitle(event.target.value)}
              required
              maxLength={180}
              disabled={isReadOnly}
              placeholder="Milestone name"
              aria-label="Milestone name"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                value={milestoneMetric}
                onChange={(event) => setMilestoneMetric(event.target.value)}
                required
                maxLength={40}
                disabled={isReadOnly}
                placeholder="Metric / unit"
                aria-label="Benchmark metric or unit"
                className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
              />
              <input
                type="number"
                value={milestoneCurrent}
                onChange={(event) => setMilestoneCurrent(event.target.value)}
                min="0"
                step="any"
                required
                disabled={isReadOnly}
                placeholder="Current"
                aria-label="Current benchmark value"
                className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
              />
              <input
                type="number"
                value={milestoneTarget}
                onChange={(event) => setMilestoneTarget(event.target.value)}
                min="0.000001"
                step="any"
                required
                disabled={isReadOnly}
                placeholder="Target"
                aria-label="Benchmark target"
                className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
              />
            </div>
            <input
              value={milestoneEvidence}
              onChange={(event) => setMilestoneEvidence(event.target.value)}
              maxLength={240}
              disabled={isReadOnly}
              placeholder="Evidence or source note (optional)"
              aria-label="Evidence or source note"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={isReadOnly || !milestoneTitle.trim() || !milestoneMetric.trim() || !milestoneCurrent || !milestoneTarget}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/50 bg-cyan-950/40 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-50"
            >
              <Flag className="h-4 w-4" /> Track milestone
            </button>
          </form>

          <div className="divide-y divide-slate-800/80">
            {milestones.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Add a measurable target to track progress and record when you reach it.
              </p>
            ) : (
              milestones.map((milestone) => {
                const progress = Math.min(100, Math.max(0, (milestone.current / milestone.target) * 100));
                const reached = milestone.current >= milestone.target;
                return (
                  <article key={milestone.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-medium text-slate-100">{milestone.title}</h3>
                        <p className="mt-1 font-mono text-xs text-slate-400">
                          {milestone.current} / {milestone.target} {milestone.metric}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full border px-2 py-1 font-mono text-[10px] ${reached ? 'border-teal-500/50 bg-teal-950/50 text-teal-300' : 'border-slate-700 text-slate-400'}`}>
                          {reached ? 'REACHED' : `${Math.round(progress)}%`}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeMilestone(milestone)}
                          disabled={isReadOnly}
                          aria-label={`Remove milestone ${milestone.title}`}
                          className="rounded-md p-1.5 text-slate-500 hover:text-red-300 disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${reached ? 'bg-teal-400' : 'bg-cyan-500'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <label className="flex items-center justify-between gap-3 text-xs text-slate-400">
                      Update current value
                      <input
                        type="number"
                        value={milestone.current}
                        onChange={(event) => updateMilestoneProgress(milestone, event.target.value)}
                        min="0"
                        step="any"
                        disabled={isReadOnly}
                        aria-label={`Current value for ${milestone.title}`}
                        className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-right text-xs text-slate-100"
                      />
                    </label>
                    {milestone.evidence && (
                      <p className="text-xs text-slate-500">Evidence note: {milestone.evidence}</p>
                    )}
                    <p className="font-mono text-[10px] text-slate-600">Tracking since {formatDate(milestone.createdAt)}</p>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      <p className="text-center font-mono text-[11px] text-slate-500">
        Workspace records are stored in this browser only. They are not sent to the AI gateway, synced, or used to trigger automation.
      </p>
    </div>
  );
}
