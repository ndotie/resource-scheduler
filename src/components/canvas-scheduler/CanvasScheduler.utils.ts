import { SchedulerResource, SchedulerTask } from "./CanvasScheduler.types";

export function generateTimeSlots(
  startTime: string,
  endTime: string,
  slotMinutes: number,
): string[] {
  const slots: string[] = [];
  let cursor = parseClockMinutes(startTime);
  const end = parseClockMinutes(endTime);

  while (cursor <= end) {
    slots.push(formatClockMinutes(cursor));
    cursor += slotMinutes;
  }

  return slots;
}

export function getMinutesBetween(start: string, end: string): number {
  return (new Date(end).getTime() - new Date(start).getTime()) / 60000;
}

export function roundToNearestSlot(date: Date, slotMinutes: number): Date {
  const rounded = new Date(date);
  const minutes = rounded.getHours() * 60 + rounded.getMinutes();
  const snappedMinutes = Math.round(minutes / slotMinutes) * slotMinutes;
  rounded.setHours(Math.floor(snappedMinutes / 60), snappedMinutes % 60, 0, 0);
  return rounded;
}

export function getTaskLeft(
  taskStart: string,
  dayStart: string,
  slotMinutes: number,
  slotWidth: number,
): number {
  const minutes = getMinutesBetween(dayStart, taskStart);
  return (minutes / slotMinutes) * slotWidth;
}

export function getTaskWidth(
  taskStart: string,
  taskEnd: string,
  slotMinutes: number,
  slotWidth: number,
): number {
  return Math.max(slotWidth, (getMinutesBetween(taskStart, taskEnd) / slotMinutes) * slotWidth);
}

export function getResourceRowIndex(
  resourceId: string,
  resources: SchedulerResource[],
): number {
  return resources.findIndex((resource) => resource.id === resourceId);
}

export function detectConflicts(params: {
  task: SchedulerTask;
  tasks: SchedulerTask[];
  resourceIds: string[];
  newStart: string;
  newEnd: string;
}): SchedulerTask[] {
  const newStartMs = new Date(params.newStart).getTime();
  const newEndMs = new Date(params.newEnd).getTime();

  return params.tasks.filter((existingTask) => {
    if (existingTask.id === params.task.id) {
      return false;
    }

    const sharesResource = existingTask.resourceIds.some((resourceId) =>
      params.resourceIds.includes(resourceId),
    );

    if (!sharesResource) {
      return false;
    }

    const existingStart = new Date(existingTask.start).getTime();
    const existingEnd = new Date(existingTask.end).getTime();
    return newStartMs < existingEnd && newEndMs > existingStart;
  });
}

export function combineDateAndTime(date: string, time: string): string {
  return `${date}T${time}:00`;
}

export function addMinutes(isoDate: string, minutes: number): string {
  return toLocalIsoWithoutTimezone(new Date(new Date(isoDate).getTime() + minutes * 60000));
}

export function formatTaskTime(start: string, end: string): string {
  return `${formatDateTimeClock(start)} - ${formatDateTimeClock(end)}`;
}

export function parseClockMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatClockMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function toLocalIsoWithoutTimezone(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
}

function formatDateTimeClock(value: string) {
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
