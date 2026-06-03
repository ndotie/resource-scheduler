export type SchedulerResource = {
  id: string;
  name: string;
  type?: "technician" | "vehicle" | "team" | string;
  metadata?: Record<string, unknown>;
};

export type SchedulerTask = {
  id: string;
  name: string;
  start: string;
  end: string;
  resourceIds: string[];
  color?: string;
  status?: string;
  metadata?: Record<string, unknown>;
};

export type TaskMoveSuccessEvent = {
  taskId: string;
  task: SchedulerTask;
  oldTask: SchedulerTask;
  newTask: SchedulerTask;
  newStart: string;
  newEnd: string;
  oldStart: string;
  oldEnd: string;
  oldResourceIds: string[];
  newResourceIds: string[];
};

export type TaskMoveConflictEvent = {
  taskId: string;
  attemptedTask: SchedulerTask;
  conflictingTasks: SchedulerTask[];
  resourceIds: string[];
  message: string;
};

export type CanvasSchedulerFilters = {
  resourceName?: string;
  taskName?: string;
  resourceType?: string;
};

export type CanvasSchedulerProps = {
  resources: SchedulerResource[];
  tasks: SchedulerTask[];
  date: string;
  startTime?: string;
  endTime?: string;
  slotMinutes?: number;
  rowHeight?: number;
  resourceColumnWidth?: number;
  slotWidth?: number;
  filters?: CanvasSchedulerFilters;
  onTaskMoveSuccess?: (event: TaskMoveSuccessEvent) => void;
  onTaskMoveConflict?: (event: TaskMoveConflictEvent) => void;
  onTaskClick?: (task: SchedulerTask) => void;
  onResourceClick?: (resource: SchedulerResource) => void;
};
