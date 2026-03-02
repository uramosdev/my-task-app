'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Head from 'next/head';
import { 
  Plus, 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Trash2, 
  Sparkles, 
  Layout, 
  ListTodo, 
  Settings, 
  Search,
  Clock,
  AlertCircle,
  MoreVertical,
  X,
  ChevronRight,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, addDays, parseISO, isToday, isTomorrow, isPast } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utility ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type Priority = 'low' | 'medium' | 'high';
type Status = 'todo' | 'in-progress' | 'done';

interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate: Date;
  priority: Priority;
  status: Status;
  tags: string[];
  createdAt: Date;
}

// --- Mock Data ---
const INITIAL_TASKS: Task[] = [
  {
    id: '1',
    title: 'Review Q3 Financial Reports',
    description: 'Analyze the quarterly earnings and prepare a summary for the board meeting.',
    dueDate: addDays(new Date(), 1),
    priority: 'high',
    status: 'todo',
    tags: ['Work', 'Finance'],
    createdAt: new Date(),
  },
  {
    id: '2',
    title: 'Buy groceries for dinner',
    description: 'Need pasta, tomatoes, basil, and parmesan.',
    dueDate: new Date(),
    priority: 'medium',
    status: 'todo',
    tags: ['Personal', 'Home'],
    createdAt: new Date(),
  },
  {
    id: '3',
    title: 'Schedule dentist appointment',
    description: 'Call Dr. Smith\'s office for a cleaning.',
    dueDate: addDays(new Date(), 5),
    priority: 'low',
    status: 'todo',
    tags: ['Health'],
    createdAt: new Date(),
  }
];

// --- Components ---

const PriorityBadge = ({ priority }: { priority: Priority }) => {
  const colors = {
    low: 'bg-blue-100 text-blue-700 border-blue-200',
    medium: 'bg-amber-100 text-amber-700 border-amber-200',
    high: 'bg-rose-100 text-rose-700 border-rose-200',
  };

  return (
    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full border", colors[priority])}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
};

export default function AITaskManager() {
  // State
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [activeTab, setActiveTab] = useState<'all' | 'today' | 'upcoming' | 'ai-focus'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  
  // AI Input State
  const [aiInput, setAiInput] = useState('');
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  // Derived State
  const filteredTasks = useMemo(() => {
    let filtered = tasks;

    if (activeTab === 'today') {
      filtered = tasks.filter(t => isToday(t.dueDate));
    } else if (activeTab === 'upcoming') {
      filtered = tasks.filter(t => !isToday(t.dueDate) && t.status !== 'done');
    } else if (activeTab === 'ai-focus') {
      // AI Logic: Sort by priority (high first), then by due date (soonest first), filter out done
      filtered = [...tasks]
        .filter(t => t.status !== 'done')
        .sort((a, b) => {
          const priorityWeight = { high: 3, medium: 2, low: 1 };
          if (priorityWeight[a.priority] !== priorityWeight[b.priority]) {
            return priorityWeight[b.priority] - priorityWeight[a.priority];
          }
          return a.dueDate.getTime() - b.dueDate.getTime();
        });
    }

    // Default sort for 'all' is just by date created or custom order, let's do date descending for 'all'
    if (activeTab === 'all') {
       filtered = [...filtered].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    return filtered;
  }, [tasks, activeTab]);

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'done').length,
    highPriority: tasks.filter(t => t.priority === 'high' && t.status !== 'done').length,
  };

  // Handlers
  const toggleTaskStatus = (id: string) => {
    setTasks(prev => prev.map(t => 
      t.id === id ? { ...t, status: t.status === 'done' ? 'todo' : 'done' } : t
    ));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    if (selectedTask?.id === id) setSelectedTask(null);
  };

  const handleAIAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    setIsProcessingAI(true);
    
    // Simulate AI Processing Delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simple Mock NLP Logic
    const input = aiInput.toLowerCase();
    let priority: Priority = 'medium';
    let dueDate = new Date();
    let title = aiInput;

    // Priority Detection
    if (input.includes('urgent') || input.includes('asap') || input.includes('important')) priority = 'high';
    if (input.includes('low priority') || input.includes('whenever')) priority = 'low';

    // Date Detection
    if (input.includes('tomorrow')) dueDate = addDays(new Date(), 1);
    else if (input.includes('next week')) dueDate = addDays(new Date(), 7);
    else if (input.includes('today')) dueDate = new Date();
    else if (input.includes('in 3 days')) dueDate = addDays(new Date(), 3);

    // Clean up title (remove date/priority keywords for cleaner title)
    title = title.replace(/tomorrow|today|next week|urgent|asap|important/gi, '').trim();
    // Capitalize first letter
    title = title.charAt(0).toUpperCase() + title.slice(1);

    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      description: 'Generated by AI Assistant based on natural language input.',
      dueDate,
      priority,
      status: 'todo',
      tags: ['AI-Generated'],
      createdAt: new Date(),
    };

    setTasks(prev => [newTask, ...prev]);
    setAiInput('');
    setIsProcessingAI(false);
    setIsAddModalOpen(false);
  };

  const handleManualAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      dueDate: new Date(formData.get('dueDate') as string),
      priority: formData.get('priority') as Priority,
      status: 'todo',
      tags: [],
      createdAt: new Date(),
    };

    setTasks(prev => [newTask, ...prev]);
    setIsAddModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex overflow-hidden">
      <Head>
        <title>AI Task Manager</title>
      </Head>

      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" fill="currentColor" />
          </div>
          <span className="font-bold text-xl tracking-tight text-gray-900">TaskAI</span>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          <SidebarItem 
            icon={<Layout size={20} />} 
            label="Dashboard" 
            active={activeTab === 'all'} 
            onClick={() => setActiveTab('all')} 
          />
          <SidebarItem 
            icon={<ListTodo size={20} />} 
            label="My Tasks" 
            active={activeTab === 'today'} 
            onClick={() => setActiveTab('today')} 
          />
          <SidebarItem 
            icon={<Calendar size={20} />} 
            label="Upcoming" 
            active={activeTab === 'upcoming'} 
            onClick={() => setActiveTab('upcoming')} 
          />
          <div className="pt-4 pb-2">
            <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">AI Features</p>
          </div>
          <SidebarItem 
            icon={<Sparkles size={20} />} 
            label="AI Focus Mode" 
            active={activeTab === 'ai-focus'} 
            onClick={() => setActiveTab('ai-focus')} 
            highlight
          />
        </nav>

        <div className="p-4 border-t border-gray-200">
          <div className="bg-indigo-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-semibold text-indigo-900">Pro Tip</span>
            </div>
            <p className="text-xs text-indigo-700 leading-relaxed">
              Use "AI Focus Mode" to automatically prioritize your most urgent tasks.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search tasks..." 
                className="w-full pl-10 pr-4 py-2 bg-gray-100 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm hover:shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Task</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 border-2 border-white shadow-sm" />
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-5xl mx-auto">
            
            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <StatCard 
                label="Total Tasks" 
                value={stats.total} 
                icon={<ListTodo className="w-5 h-5 text-blue-600" />} 
                color="bg-blue-50 text-blue-600"
              />
              <StatCard 
                label="Completed" 
                value={stats.completed} 
                icon={<CheckCircle2 className="w-5 h-5 text-green-600" />} 
                color="bg-green-50 text-green-600"
              />
              <StatCard 
                label="High Priority" 
                value={stats.highPriority} 
                icon={<AlertCircle className="w-5 h-5 text-rose-600" />} 
                color="bg-rose-50 text-rose-600"
              />
            </div>

            {/* Task List Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {activeTab === 'ai-focus' ? 'AI Focus Mode' : 
                   activeTab === 'today' ? "Today's Tasks" : 
                   activeTab === 'upcoming' ? 'Upcoming Tasks' : 'All Tasks'}
                </h1>
                <p className="text-gray-500 text-sm mt-1">
                  {activeTab === 'ai-focus' 
                    ? 'Tasks automatically sorted by urgency and importance.' 
                    : `You have ${filteredTasks.length} tasks on your list.`}
                </p>
              </div>
              
              {activeTab === 'ai-focus' && (
                <div className="flex items-center gap-2 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium animate-pulse">
                  <Sparkles className="w-3 h-3" />
                  AI Optimized
                </div>
              )}
            </div>

            {/* Task List */}
            <div className="space-y-3">
              <AnimatePresence mode='popLayout'>
                {filteredTasks.map((task) => (
                  <motion.div
                    layout
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={() => setSelectedTask(task)}
                    className={cn(
                      "group bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center gap-4",
                      task.status === 'done' && "opacity-60 bg-gray-50"
                    )}
                  >
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTaskStatus(task.id);
                      }}
                      className={cn(
                        "flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors",
                        task.status === 'done' 
                          ? "bg-green-500 border-green-500 text-white" 
                          : "border-gray-300 hover:border-indigo-500 text-transparent"
                      )}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className={cn(
                          "font-semibold text-gray-900 truncate",
                          task.status === 'done' && "line-through text-gray-500"
                        )}>
                          {task.title}
                        </h3>
                        <PriorityBadge priority={task.priority} />
                        {task.tags.includes('AI-Generated') && (
                          <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> AI
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {isToday(task.dueDate) ? 'Today' : isTomorrow(task.dueDate) ? 'Tomorrow' : format(task.dueDate, 'MMM d')}
                        </span>
                        {task.description && (
                          <span className="truncate max-w-[200px] hidden sm:inline-block">
                            {task.description}
                          </span>
                        )}
                      </div>
                    </div>

                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTask(task.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {filteredTasks.length === 0 && (
                <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ListTodo className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900">No tasks found</h3>
                  <p className="text-gray-500">Get started by creating a new task.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Add Task Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Add New Task</h2>
                  <p className="text-sm text-gray-500">Use AI to generate details automatically</p>
                </div>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto">
                {/* AI Input Section */}
                <div className="mb-8">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    Smart Input (AI)
                  </label>
                  <form onSubmit={handleAIAdd} className="relative">
                    <input
                      type="text"
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      placeholder="e.g., 'Meeting with John tomorrow at 2pm high priority'"
                      className="w-full pl-4 pr-12 py-3 bg-indigo-50 border border-indigo-100 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                    />
                    <button 
                      type="submit"
                      disabled={isProcessingAI || !aiInput.trim()}
                      className="absolute right-2 top-2 bottom-2 px-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                    >
                      {isProcessingAI ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                  </form>
                  <p className="text-xs text-gray-400 mt-2 ml-1">
                    Try typing naturally. The AI will detect dates, times, and priority levels.
                  </p>
                </div>

                <div className="relative mb-8">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">Or add manually</span>
                  </div>
                </div>

                {/* Manual Form */}
                <form id="manual-task-form" onSubmit={handleManualAdd} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
                    <input 
                      name="title"
                      required
                      type="text" 
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                      placeholder="What needs to be done?"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea 
                      name="description"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
                      placeholder="Add details..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                      <input 
                        name="dueDate"
                        type="date" 
                        required
                        defaultValue={format(new Date(), 'yyyy-MM-dd')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                      <select 
                        name="priority"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  </div>
                </form>
              </div>

              <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  form="manual-task-form"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors shadow-sm"
                >
                  Create Task
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Task Detail Sidebar (Simple Overlay) */}
      <AnimatePresence>
        {selectedTask && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTask(null)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Task Details</h2>
                <button 
                  onClick={() => setSelectedTask(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="p-6 flex-1 overflow-y-auto">
                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-4">
                    <button 
                      onClick={() => toggleTaskStatus(selectedTask.id)}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors",
                        selectedTask.status === 'done' 
                          ? "bg-green-500 border-green-500 text-white" 
                          : "border-gray-300 hover:border-indigo-500"
                      )}
                    >
                      {selectedTask.status === 'done' && <CheckCircle2 className="w-5 h-5" />}
                    </button>
                    <h1 className={cn(
                      "text-2xl font-bold text-gray-900",
                      selectedTask.status === 'done' && "line-through text-gray-400"
                    )}>
                      {selectedTask.title}
                    </h1>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-6">
                    <PriorityBadge priority={selectedTask.priority} />
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full border bg-gray-100 text-gray-600 border-gray-200 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(selectedTask.dueDate, 'MMMM d, yyyy')}
                    </span>
                  </div>

                  <div className="prose prose-sm max-w-none text-gray-600 bg-gray-50 p-4 rounded-xl">
                    {selectedTask.description || "No description provided."}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Activity</h3>
                  <div className="space-y-3">
                    <div className="flex gap-3 text-sm">
                      <div className="w-2 h-2 mt-1.5 rounded-full bg-blue-500 shrink-0" />
                      <div>
                        <p className="text-gray-900">Task created</p>
                        <p className="text-gray-500 text-xs">{format(selectedTask.createdAt, 'MMM d, h:mm a')}</p>
                      </div>
                    </div>
                    {selectedTask.status === 'done' && (
                      <div className="flex gap-3 text-sm">
                        <div className="w-2 h-2 mt-1.5 rounded-full bg-green-500 shrink-0" />
                        <div>
                          <p className="text-gray-900">Task completed</p>
                          <p className="text-gray-500 text-xs">Just now</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-100 bg-gray-50">
                <button 
                  onClick={() => deleteTask(selectedTask.id)}
                  className="w-full py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Task
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Subcomponents ---

function SidebarItem({ icon, label, active, onClick, highlight = false }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, highlight?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
        active 
          ? "bg-indigo-50 text-indigo-700" 
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
        highlight && !active && "text-indigo-600 bg-indigo-50/50"
      )}
    >
      <span className={cn(
        "transition-colors",
        active ? "text-indigo-600" : "text-gray-400 group-hover:text-gray-600"
      )}>
        {icon}
      </span>
      {label}
      {highlight && (
        <span className="ml-auto text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full">
          AI
        </span>
      )}
    </button>
  );
}

function StatCard({ label, value, icon, color }: { label: string, value: number, icon: React.ReactNode, color: string }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
      <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center", color)}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}