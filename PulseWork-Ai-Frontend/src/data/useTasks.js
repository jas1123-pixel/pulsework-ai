import { useEffect, useState } from "react";
import { apiRequest } from "./api";
import { connectSocket } from "./socket";

const pad = (n) => String(n).padStart(2, "0");
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayStr = () => toStr(new Date());
export const formatDate = (s) =>
  new Date(s + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function useTasks(scope = "mine") {
  const [result, setResult] = useState({ scope: null, tasks: [], error: "" });
  const loading = result.scope !== scope;
  const tasks = result.scope === scope ? result.tasks : [];
  const error = result.scope === scope ? result.error : "";

  useEffect(() => {
    let active = true;

    const loadTasks = () => {
      apiRequest(`/tasks?scope=${encodeURIComponent(scope)}`)
        .then(({ tasks: savedTasks }) => {
          if (active) setResult({ scope, tasks: savedTasks, error: "" });
        })
        .catch((requestError) => {
          if (active) setResult((current) => ({ scope, tasks: current.scope === scope ? current.tasks : [], error: requestError.message }));
        });
    };

    loadTasks();
    const intervalId = setInterval(loadTasks, 4000);
    window.addEventListener("focus", loadTasks);

    const socket = connectSocket();
    const onCreated = ({ task }) => {
      if (!task?.id) return;
      setResult((current) => {
        if (current.scope !== scope) return current;
        if (current.tasks.some((item) => item.id === task.id)) return current;
        return { ...current, tasks: [task, ...current.tasks] };
      });
    };
    const onUpdated = ({ task }) => {
      if (!task?.id) return;
      setResult((current) => {
        if (current.scope !== scope) return current;
        return { ...current, tasks: current.tasks.map((item) => item.id === task.id ? task : item) };
      });
    };
    const onDeleted = ({ id }) => {
      if (!id) return;
      setResult((current) => {
        if (current.scope !== scope) return current;
        return { ...current, tasks: current.tasks.filter((item) => item.id !== id) };
      });
    };
    socket.on("task:created", onCreated);
    socket.on("task:updated", onUpdated);
    socket.on("task:deleted", onDeleted);

    return () => {
      active = false;
      clearInterval(intervalId);
      window.removeEventListener("focus", loadTasks);
      socket.off("task:created", onCreated);
      socket.off("task:updated", onUpdated);
      socket.off("task:deleted", onDeleted);
    };
  }, [scope]);

  const updateTaskStatus = async (id, status) => {
    try {
      const { task: updatedTask } = await apiRequest(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setResult((current) => current.scope !== scope ? current : {
        ...current,
        tasks: current.tasks.map((item) => item.id === id ? updatedTask : item),
      });
    } catch (requestError) {
      setResult((current) => current.scope !== scope ? current : { ...current, error: requestError.message });
    }
  };

  const deleteTask = async (id) => {
    try {
      await apiRequest(`/tasks/${id}`, { method: "DELETE" });
      setResult((current) => current.scope !== scope ? current : {
        ...current,
        tasks: current.tasks.filter((item) => item.id !== id),
      });
    } catch (requestError) {
      setResult((current) => current.scope !== scope ? current : { ...current, error: requestError.message });
    }
  };

  return { tasks, loading, error, updateTaskStatus, deleteTask };
}
