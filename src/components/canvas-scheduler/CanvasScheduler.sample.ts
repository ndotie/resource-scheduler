import { SchedulerResource, SchedulerTask } from "./CanvasScheduler.types";

export const sampleResources: SchedulerResource[] = [
  {
    id: "tech-1",
    name: "Andrew Ndotela",
    type: "technician",
  },
  {
    id: "tech-2",
    name: "Admin User",
    type: "technician",
  },
  {
    id: "tech-3",
    name: "User User",
    type: "technician",
  },
  {
    id: "truck-1",
    name: "Truck 1",
    type: "vehicle",
  },
];

export const sampleTasks: SchedulerTask[] = [
  {
    id: "task-1",
    name: "Meter Replacement",
    start: "2026-06-01T08:00:00",
    end: "2026-06-01T09:00:00",
    resourceIds: ["tech-1"],
    color: "#2563EB",
    status: "Scheduled",
  },
  {
    id: "task-2",
    name: "Transformer Inspection",
    start: "2026-06-01T09:30:00",
    end: "2026-06-01T11:00:00",
    resourceIds: ["tech-2"],
    color: "#DC2626",
    status: "Scheduled",
  },
  {
    id: "task-3",
    name: "Line Maintenance",
    start: "2026-06-01T11:00:00",
    end: "2026-06-01T12:30:00",
    resourceIds: ["tech-1", "tech-3"],
    color: "#16A34A",
    status: "Shared",
  },
  {
    id: "task-4",
    name: "Site Visit",
    start: "2026-06-01T13:00:00",
    end: "2026-06-01T14:00:00",
    resourceIds: ["tech-2", "truck-1"],
    color: "#9333EA",
    status: "Shared",
  },
  {
    id: "task-5",
    name: "Customer Complaint",
    start: "2026-06-01T15:00:00",
    end: "2026-06-01T16:30:00",
    resourceIds: ["tech-3"],
    color: "#F59E0B",
    status: "Urgent",
  },
];
