import { useMemo, useState } from "react";
import {
  CanvasScheduler,
  CanvasSchedulerFilters,
  sampleResources,
  sampleTasks,
  SchedulerTask,
} from "./components/canvas-scheduler";

export default function App() {
  const [tasks, setTasks] = useState<SchedulerTask[]>(sampleTasks);
  const [filters, setFilters] = useState<CanvasSchedulerFilters>({
    resourceName: "",
    taskName: "",
    resourceType: "",
  });
  const [message, setMessage] = useState("Drag tasks to reschedule them.");

  const resourceTypes = useMemo(
    () => Array.from(new Set(sampleResources.map((resource) => resource.type).filter(Boolean))),
    [],
  );

  return (
    <main className="app-shell">
      <section className="app-toolbar" aria-label="Scheduler filters">
        <div>
          <h1>Canvas Scheduler</h1>
          <p>{message}</p>
        </div>

        <label>
          Resource
          <input
            value={filters.resourceName}
            onChange={(event) =>
              setFilters((current) => ({ ...current, resourceName: event.target.value }))
            }
            placeholder="Filter resources"
          />
        </label>

        <label>
          Task
          <input
            value={filters.taskName}
            onChange={(event) =>
              setFilters((current) => ({ ...current, taskName: event.target.value }))
            }
            placeholder="Filter tasks"
          />
        </label>

        <label>
          Type
          <select
            value={filters.resourceType}
            onChange={(event) =>
              setFilters((current) => ({ ...current, resourceType: event.target.value }))
            }
          >
            <option value="">All</option>
            {resourceTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
      </section>

      <CanvasScheduler
        resources={sampleResources}
        tasks={tasks}
        date="2026-06-01"
        startTime="08:00"
        endTime="18:00"
        slotMinutes={30}
        filters={filters}
        onTaskMoveSuccess={({ oldTask, newTask, newStart, newEnd }) => {
          setTasks((currentTasks) =>
            currentTasks.map((task) => (task.id === oldTask.id ? newTask : task)),
          );
          setMessage(`Moved ${newTask.name} to ${formatMessageTime(newStart)}-${formatMessageTime(newEnd)}.`);
        }}
        onTaskMoveConflict={(event) => {
          setMessage(event.message);
        }}
        onTaskClick={(task) => setMessage(`Selected ${task.name}.`)}
        onResourceClick={(resource) => setMessage(`Selected ${resource.name}.`)}
      />
    </main>
  );
}

function formatMessageTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
