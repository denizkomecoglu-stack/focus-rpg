import { useState, useEffect } from 'react';
import {
  Plus,
  Check,
  Pencil,
  Trash2,
  X,
  Sparkles,
  ListTodo,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TaskBoard({ onStatsChange }) {
  const { setUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [error, setError] = useState('');
  const [xpToast, setXpToast] = useState(null);

  // Görevleri ilk açılışta çek
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get('/tasks');
        const list = Array.isArray(res.data) ? res.data : res.data.tasks || [];
        setTasks(list);
      } catch (err) {
        setError('Error while fetching tasks.');
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // Üst sekme barındaki "Tamamlanan: X / Y" sayacını güncel tut
  useEffect(() => {
    if (!onStatsChange) return;
    const completed = tasks.filter((t) => t.isCompleted).length;
    onStatsChange({ completed, total: tasks.length });
  }, [tasks, onStatsChange]);

  const showToast = (text, positive = true) => {
    setXpToast({ text, positive });
    setTimeout(() => setXpToast(null), 2200);
  };

  // Yeni Görev Ekle (POST /api/tasks)
  const handleAddTask = async (e) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;

    setAdding(true);
    setError('');
    try {
      const res = await api.post('/tasks', { title: trimmed });
      const created = res.data.task || res.data;
      setTasks((prev) => [created, ...prev]);
      setNewTitle('');
    } catch (err) {
      setError(err.response?.data?.error || 'Error while adding task.');
    } finally {
      setAdding(false);
    }
  };

  // Görevi Tamamla / Geri Al (PUT /api/tasks/:id) -> +15 / -15 XP
  const handleToggleComplete = async (task) => {
    if (busyId === task.id) return;
    setBusyId(task.id);
    setError('');

    try {
      const res = await api.put(`/tasks/${task.id}`, {
        isCompleted: !task.isCompleted,
      });

      const updatedTask = res.data.task || {
        ...task,
        isCompleted: !task.isCompleted,
      };

      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? updatedTask : t))
      );

      if (res.data.user) {
        setUser((prev) => ({ ...prev, ...res.data.user }));
      }

      if (res.data.xpChange > 0) {
        showToast(`+${res.data.xpChange} Earned XP!`, true);
      } else if (res.data.xpChange < 0) {
        showToast(`${res.data.xpChange} XP deducted.`, false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error while updating task.');
    } finally {
      setBusyId(null);
    }
  };

  // Görev Başlığını Düzenle (PUT /api/tasks/:id)
  const handleSaveEdit = async (taskId) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;

    setBusyId(taskId);
    setError('');
    try {
      const res = await api.put(`/tasks/${taskId}`, { title: trimmed });
      const updatedTask = res.data.task;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? updatedTask || { ...t, title: trimmed } : t
        )
      );
      setEditingId(null);
      setEditingTitle('');
    } catch (err) {
      setError(err.response?.data?.error || 'Error while editing task.');
    } finally {
      setBusyId(null);
    }
  };

  // Görevi Sil (DELETE /api/tasks/:id)
  const handleDeleteTask = async (taskId) => {
    if (busyId === taskId) return;
    setBusyId(taskId);
    setError('');

    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      setError(err.response?.data?.error || 'Error while deleting task.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Sabit Görev Ekleme Barı */}
      <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 shrink-0">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add new task (Örn: Algorithm Section 3)..."
          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={adding || !newTitle.trim()}
          className="bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-mono font-bold text-xs px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{adding ? 'Adding...' : 'Add Task'}</span>
        </button>
      </form>

      {xpToast && (
        <div
          className={`px-3 py-1.5 rounded-lg border text-[11px] font-mono flex items-center gap-2 shrink-0 ${
            xpToast.positive
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{xpToast.text}</span>
        </div>
      )}

      {error && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300 text-[11px] font-mono flex items-center gap-2 shrink-0">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Kendi İçinde Kayan Görev Listesi */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-1 min-h-0">
        {loading ? (
          <div className="py-10 text-center font-mono text-xs text-slate-500">
            Tasks are loading...
          </div>
        ) : tasks.length === 0 ? (
          <div className="py-10 px-4 text-center bg-slate-950/60 border border-dashed border-slate-800 rounded-xl">
            <ListTodo className="w-7 h-7 text-slate-600 mx-auto mb-2" />
            <p className="font-mono text-xs text-slate-400">
              You don't have any daily tasks yet. Add your first task and start earning +15 XP.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => {
              const isEditing = editingId === task.id;
              const isBusy = busyId === task.id;

              return (
                <li
                  key={task.id}
                  className={`group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg border transition ${
                    task.isCompleted
                      ? 'bg-slate-950/50 border-slate-800/60'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleComplete(task)}
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition cursor-pointer ${
                        task.isCompleted
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                          : 'border-slate-600 hover:border-indigo-400 bg-slate-900'
                      }`}
                    >
                      {task.isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          autoFocus
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(task.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="flex-1 bg-slate-900 border border-indigo-500 rounded px-2 py-0.5 text-xs font-mono text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(task.id)}
                          className="p-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                          title="Save"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-mono truncate ${
                          task.isCompleted
                            ? 'line-through text-slate-500'
                            : 'text-slate-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          task.isCompleted
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        }`}
                      >
                        +15 XP
                      </span>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingId(task.id);
                          setEditingTitle(task.title);
                        }}
                        title="Edit"
                        className="p-1 rounded text-slate-500 hover:text-indigo-400 hover:bg-slate-900 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteTask(task.id)}
                        title="Delete"
                        className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}