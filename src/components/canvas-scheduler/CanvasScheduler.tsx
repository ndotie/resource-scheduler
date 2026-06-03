import { PointerEvent, useMemo, useRef, useState } from "react";
import {
  CanvasSchedulerProps,
  SchedulerResource,
  SchedulerTask,
} from "./CanvasScheduler.types";
import {
  addMinutes,
  combineDateAndTime,
  detectConflicts,
  formatTaskTime,
  generateTimeSlots,
  getMinutesBetween,
  getTaskLeft,
  getTaskWidth,
  toLocalIsoWithoutTimezone,
} from "./CanvasScheduler.utils";
import "./CanvasScheduler.css";

type DragState = {
  task: SchedulerTask;
  originResourceId: string;
  pointerId: number;
  startX: number;
  startY: number;
  previewX: number;
  previewY: number;
};

const DEFAULT_START_TIME = "08:00";
const DEFAULT_END_TIME = "18:00";
const DEFAULT_SLOT_MINUTES = 30;
const DEFAULT_ROW_HEIGHT = 64;
const DEFAULT_RESOURCE_COLUMN_WIDTH = 220;
const DEFAULT_SLOT_WIDTH = 80;

export function CanvasScheduler({
  resources,
  tasks,
  date,
  startTime = DEFAULT_START_TIME,
  endTime = DEFAULT_END_TIME,
  slotMinutes = DEFAULT_SLOT_MINUTES,
  rowHeight = DEFAULT_ROW_HEIGHT,
  resourceColumnWidth = DEFAULT_RESOURCE_COLUMN_WIDTH,
  slotWidth = DEFAULT_SLOT_WIDTH,
  filters,
  onTaskMoveSuccess,
  onTaskMoveConflict,
  onTaskClick,
  onResourceClick,
}: CanvasSchedulerProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const slots = useMemo(
    () => generateTimeSlots(startTime, endTime, slotMinutes),
    [endTime, slotMinutes, startTime],
  );

  const dayStart = useMemo(() => combineDateAndTime(date, startTime), [date, startTime]);
  const dayEnd = useMemo(() => combineDateAndTime(date, endTime), [date, endTime]);
  const timelineWidth = Math.max(0, (slots.length - 1) * slotWidth);
  const lowerResourceName = filters?.resourceName?.trim().toLowerCase() ?? "";
  const lowerTaskName = filters?.taskName?.trim().toLowerCase() ?? "";
  const lowerResourceType = filters?.resourceType?.trim().toLowerCase() ?? "";

  const visibleResources = useMemo(
    () =>
      resources.filter((resource) => {
        const matchesName =
          !lowerResourceName || resource.name.toLowerCase().includes(lowerResourceName);
        const matchesType =
          !lowerResourceType || (resource.type ?? "").toLowerCase() === lowerResourceType;
        return matchesName && matchesType;
      }),
    [lowerResourceName, lowerResourceType, resources],
  );

  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => !lowerTaskName || task.name.toLowerCase().includes(lowerTaskName)),
    [lowerTaskName, tasks],
  );

  const taskById = useMemo(
    () => new Map(tasks.map((task) => [task.id, task])),
    [tasks],
  );

  function handlePointerDown(
    event: PointerEvent<HTMLButtonElement>,
    task: SchedulerTask,
    resourceId: string,
  ) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragState({
      task,
      originResourceId: resourceId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      previewX: 0,
      previewY: 0,
    });
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragState) {
      return;
    }

    setDragState({
      ...dragState,
      previewX: event.clientX - dragState.startX,
      previewY: event.clientY - dragState.startY,
    });
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!dragState || event.pointerId !== dragState.pointerId) {
      return;
    }

    const currentTask = taskById.get(dragState.task.id) ?? dragState.task;
    const duration = getMinutesBetween(currentTask.start, currentTask.end);
    const deltaSlots = Math.round(dragState.previewX / slotWidth);
    const deltaMinutes = deltaSlots * slotMinutes;
    const snappedStart = clampStart(addMinutes(currentTask.start, deltaMinutes), duration);
    const snappedEnd = addMinutes(snappedStart, duration);
    const resourceIds = resolveDropResourceIds(currentTask, dragState);
    const attemptedTask = {
      ...currentTask,
      start: snappedStart,
      end: snappedEnd,
      resourceIds,
    };

    const conflicts = detectConflicts({
      task: currentTask,
      tasks,
      resourceIds,
      newStart: snappedStart,
      newEnd: snappedEnd,
    });

    if (conflicts.length > 0) {
      onTaskMoveConflict?.({
        taskId: currentTask.id,
        attemptedTask,
        conflictingTasks: conflicts,
        resourceIds,
        message: `${currentTask.name} conflicts with ${conflicts.map((task) => task.name).join(", ")}.`,
      });
      setDragState(null);
      return;
    }

    const changed =
      currentTask.start !== snappedStart ||
      currentTask.end !== snappedEnd ||
      currentTask.resourceIds.join("|") !== resourceIds.join("|");

    if (changed) {
      onTaskMoveSuccess?.({
        taskId: currentTask.id,
        task: currentTask,
        oldTask: currentTask,
        newTask: attemptedTask,
        newStart: snappedStart,
        newEnd: snappedEnd,
        oldStart: currentTask.start,
        oldEnd: currentTask.end,
        oldResourceIds: currentTask.resourceIds,
        newResourceIds: resourceIds,
      });
    }

    setDragState(null);
  }

  function handlePointerCancel() {
    setDragState(null);
  }

  function resolveDropResourceIds(task: SchedulerTask, state: DragState) {
    if (task.resourceIds.length > 1) {
      return task.resourceIds;
    }

    const originIndex = visibleResources.findIndex(
      (resource) => resource.id === state.originResourceId,
    );
    const rowDelta = Math.round(state.previewY / rowHeight);
    const nextIndex = clamp(originIndex + rowDelta, 0, visibleResources.length - 1);
    return [visibleResources[nextIndex]?.id ?? state.originResourceId];
  }

  function clampStart(nextStart: string, durationMinutes: number) {
    const minMs = new Date(dayStart).getTime();
    const maxMs = new Date(dayEnd).getTime() - durationMinutes * 60000;
    const next = new Date(nextStart);
    const clamped = clamp(next.getTime(), minMs, maxMs);
    return toLocalIsoWithoutTimezone(new Date(clamped));
  }

  return (
    <section className="canvas-scheduler" aria-label="Canvas scheduler">
      <div
        ref={boardRef}
        className="canvas-scheduler__scroll"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={
          {
            "--resource-column-width": `${resourceColumnWidth}px`,
            "--row-height": `${rowHeight}px`,
            "--slot-width": `${slotWidth}px`,
            "--timeline-width": `${timelineWidth}px`,
          } as React.CSSProperties
        }
      >
        <div className="canvas-scheduler__grid">
          <div className="canvas-scheduler__corner">Resource</div>
          <div className="canvas-scheduler__time-header" style={{ width: timelineWidth }}>
            {slots.slice(0, -1).map((slot) => (
              <div className="canvas-scheduler__time-slot" key={slot}>
                {slot}
              </div>
            ))}
          </div>

          <div className="canvas-scheduler__resource-list">
            {visibleResources.map((resource) => (
              <button
                className="canvas-scheduler__resource"
                key={resource.id}
                type="button"
                onClick={() => onResourceClick?.(resource)}
              >
                <span>{resource.name}</span>
                {resource.type ? <small>{resource.type}</small> : null}
              </button>
            ))}
          </div>

          <div className="canvas-scheduler__timeline" style={{ width: timelineWidth }}>
            {visibleResources.map((resource) => (
              <div
                className="canvas-scheduler__row"
                key={resource.id}
                style={{ height: rowHeight }}
              >
                <div className="canvas-scheduler__row-grid">
                  {slots.slice(0, -1).map((slot) => (
                    <span key={`${resource.id}-${slot}`} />
                  ))}
                </div>
                {getTasksForResource(resource, visibleTasks).map((task) => (
                  <TaskBlock
                    key={`${task.id}-${resource.id}`}
                    task={task}
                    resourceId={resource.id}
                    dayStart={dayStart}
                    slotMinutes={slotMinutes}
                    slotWidth={slotWidth}
                    dragState={dragState}
                    onPointerDown={handlePointerDown}
                    onTaskClick={onTaskClick}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {visibleResources.length === 0 ? (
          <div className="canvas-scheduler__empty">No resources match the current filters.</div>
        ) : null}
      </div>
    </section>
  );
}

function TaskBlock({
  task,
  resourceId,
  dayStart,
  slotMinutes,
  slotWidth,
  dragState,
  onPointerDown,
  onTaskClick,
}: {
  task: SchedulerTask;
  resourceId: string;
  dayStart: string;
  slotMinutes: number;
  slotWidth: number;
  dragState: DragState | null;
  onPointerDown: (
    event: PointerEvent<HTMLButtonElement>,
    task: SchedulerTask,
    resourceId: string,
  ) => void;
  onTaskClick?: (task: SchedulerTask) => void;
}) {
  const isDragging = dragState?.task.id === task.id;
  const isOriginBlock = dragState?.originResourceId === resourceId;
  const transform =
    isDragging && isOriginBlock
      ? `translate(${dragState.previewX}px, ${task.resourceIds.length > 1 ? 0 : dragState.previewY}px)`
      : undefined;
  const opacity = isDragging && !isOriginBlock ? 0.4 : undefined;

  return (
    <button
      className="canvas-scheduler__task"
      type="button"
      onClick={() => onTaskClick?.(task)}
      onPointerDown={(event) => handleTaskPointerDown(event, task, resourceId, onPointerDown)}
      style={{
        backgroundColor: task.color ?? "#2563eb",
        left: getTaskLeft(task.start, dayStart, slotMinutes, slotWidth),
        width: getTaskWidth(task.start, task.end, slotMinutes, slotWidth) - 8,
        transform,
        opacity,
        zIndex: isDragging && isOriginBlock ? 10 : undefined,
      }}
      title={`${task.name} ${formatTaskTime(task.start, task.end)}`}
    >
      <strong>{task.name}</strong>
      <span>{formatTaskTime(task.start, task.end)}</span>
      {task.status ? <em>{task.status}</em> : null}
    </button>
  );
}

function handleTaskPointerDown(
  event: PointerEvent<HTMLButtonElement>,
  task: SchedulerTask,
  resourceId: string,
  onPointerDown: (
    event: PointerEvent<HTMLButtonElement>,
    task: SchedulerTask,
    resourceId: string,
  ) => void,
) {
  event.preventDefault();
  onPointerDown(event, task, resourceId);
}

function getTasksForResource(resource: SchedulerResource, tasks: SchedulerTask[]) {
  return tasks.filter((task) => task.resourceIds.includes(resource.id));
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
