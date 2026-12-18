export const PERSONAL_WORKSPACE_STORAGE_KEY = 'zerolabz_nexus_personal_workspace';

type JsonRecord = Record<string, unknown>;

interface CompletedTaskContext {
  title: string;
  area: string;
  skill: string;
  completedAt: string;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(record: JsonRecord, key: string): string {
  const value = record[key];
  if (typeof value !== 'string') {
    throw new Error(`Saved workspace field "${key}" is invalid.`);
  }
  return value;
}

function requiredNumber(record: JsonRecord, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Saved workspace field "${key}" is invalid.`);
  }
  return value;
}

function clip(value: string, limit: number): string {
  return value.trim().slice(0, limit);
}

export function getPersonalProgressContext(): string {
  const stored = window.localStorage.getItem(PERSONAL_WORKSPACE_STORAGE_KEY);
  if (!stored) return '';

  const parsed: unknown = JSON.parse(stored);
  if (!isRecord(parsed) || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.milestones)) {
    throw new Error('Saved workspace records are invalid. No progress context was sent.');
  }

  const completedTasks = parsed.tasks
    .map((value): CompletedTaskContext | undefined => {
      if (!isRecord(value)) throw new Error('A saved task record is invalid. No progress context was sent.');
      const status = requiredString(value, 'status');
      if (status !== 'done') return undefined;
      return {
        title: clip(requiredString(value, 'title'), 180),
        area: clip(requiredString(value, 'area'), 40),
        skill: clip(requiredString(value, 'skill'), 100),
        completedAt: requiredString(value, 'completedAt'),
      };
    })
    .filter((task): task is CompletedTaskContext => task !== undefined)
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt))
    .slice(0, 8);

  const milestones = parsed.milestones
    .map((value) => {
      if (!isRecord(value)) throw new Error('A saved milestone record is invalid. No progress context was sent.');
      return {
        title: clip(requiredString(value, 'title'), 180),
        metric: clip(requiredString(value, 'metric'), 40),
        current: requiredNumber(value, 'current'),
        target: requiredNumber(value, 'target'),
      };
    })
    .slice(0, 8);

  if (completedTasks.length === 0 && milestones.length === 0) return '';

  const lines = [
    'User-shared progress snapshot. This is user-entered local tracking, not independently verified evidence:',
  ];
  for (const task of completedTasks) {
    const skill = task.skill ? `; user-listed skill: ${task.skill}` : '';
    lines.push(`- Completed: ${task.title} (${task.area}${skill})`);
  }
  for (const milestone of milestones) {
    const reached = milestone.current >= milestone.target ? 'target reached' : 'in progress';
    lines.push(
      `- Benchmark: ${milestone.title} — ${milestone.current}/${milestone.target} ${milestone.metric} (${reached})`
    );
  }
  return lines.join('\n').slice(0, 7000);
}
