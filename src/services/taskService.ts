import type { Task } from '../types/task';

const rawBaseUrl = process.env.EXPO_PUBLIC_API_URL;
const BASE_URL = rawBaseUrl ? rawBaseUrl.replace(/\/+$/, '') : '';

type Priority = NonNullable<Task['priority']>;

export interface CreateTaskPayload {
  title: string;
  description?: string;
  completed?: boolean;
  priority?: Priority;
}

interface ApiTask {
  id?: number | string;
  title?: string;
  description?: string | null;
  completed?: boolean;
  priority?: string | null;
}

function normalizePriority(rawPriority?: string | null): Priority {
  const normalized = rawPriority?.trim().toLowerCase();
  if (normalized === 'baja' || normalized === 'media' || normalized === 'alta') {
    return normalized as Priority;
  }
  return 'media' as Priority;
}

function normalizeTask(raw: ApiTask, fallbackPayload?: CreateTaskPayload): Task {
  const resolvedId =
    raw.id !== undefined && raw.id !== null
      ? String(raw.id)
      : `temp-${Date.now()}`;

  return {
    id: resolvedId,
    title: raw.title ?? fallbackPayload?.title.trim() ?? '',
    description:
      raw.description ??
      fallbackPayload?.description ??
      'Tarea creada durante el taller de debugging.',
    completed: Boolean(raw.completed ?? fallbackPayload?.completed ?? false),
    priority: normalizePriority(raw.priority ?? fallbackPayload?.priority),
  } as Task;
}

export async function fetchTasks(simulateFailure = false): Promise<Task[]> {
  if (simulateFailure) {
    throw new Error('HTTP 503: servidor temporalmente indisponible (simulado)');
  }

  if (!BASE_URL) {
    throw new Error('Falta configurar EXPO_PUBLIC_API_URL en el archivo .env');
  }

  const response = await fetch(`${BASE_URL}/tasks`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: no se pudieron obtener las tareas`);
  }

  const data = (await response.json()) as ApiTask[];
  if (!Array.isArray(data)) {
    throw new Error('La respuesta del servidor no tiene el formato de lista esperado');
  }

  return data.map((item) => normalizeTask(item));
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  if (!BASE_URL) {
    throw new Error('Falta configurar EXPO_PUBLIC_API_URL en el archivo .env');
  }

  const cleanTitle = payload.title.trim();
  const bodyPayload = {
    title: cleanTitle,
    description:
      payload.description ?? 'Tarea creada durante el taller de debugging.',
    completed: payload.completed ?? false,
    ...(payload.priority ? { priority: payload.priority } : {}),
  };

  const response = await fetch(`${BASE_URL}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(bodyPayload),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: no se pudo crear la tarea`);
  }

  const rawText = await response.text();
  if (!rawText) {
    return normalizeTask({}, bodyPayload);
  }

  const parsed = JSON.parse(rawText) as ApiTask | { data?: ApiTask; task?: ApiTask };
  const createdTask =
    'data' in parsed && parsed.data
      ? parsed.data
      : 'task' in parsed && parsed.task
        ? parsed.task
        : (parsed as ApiTask);

  return normalizeTask(createdTask, bodyPayload);
}