import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { TaskCard } from '../src/components/TaskCard';
import { StatusTabs } from '../src/components/StatusTabs';
import { createTask, fetchTasks } from '../src/services/taskService';
import type { Task, TaskStatus } from '../src/types/task';
import { filterTasks } from '../src/utils/taskFilters';
import { isValidTaskTitle } from '../src/utils/taskValidation';

export default function TaskManagerScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todas');
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  async function loadTasks(simulateFailure = false) {
    setLoading(true);
    setError(null);
    try {
      const records = await fetchTasks(simulateFailure);
      setTasks(records);
    } catch (caught) {
      console.error('[taskService] No se cargaron las tareas', caught);
      setError('No pudimos cargar las tareas. Probá otra vez.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  const visibleTasks = useMemo(
    () => filterTasks(tasks, query, status),
    [tasks, query, status]
  );

  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  function toggleTask(id: string) {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  }

  async function addTask() {
    if (!isValidTaskTitle(newTitle)) {
      setFeedback('Ingresá un nombre válido para continuar.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFeedback('');

    try {
      const created = await createTask({
        title: newTitle.trim(),
        description: 'Tarea creada durante el taller de debugging.',
        priority: 'media',
        completed: false,
      });

      setTasks((previous) => [created, ...previous]);
      setNewTitle('');
      setFeedback('Tarea guardada en el servidor.');
      Keyboard.dismiss();
    } catch (caught) {
      console.error('[taskService] No se pudo crear la tarea', caught);
      setError('No pudimos guardar la tarea. Probá otra vez.');
    } finally {
      setSubmitting(false);
    }
  }

  function deleteTask(id: string) {
    setTasks((previous) => previous.filter((task) => task.id !== id));
    setFeedback('Tarea eliminada.');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        data={loading ? [] : visibleTasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            onToggle={() => toggleTask(item.id)}
            onDelete={() => deleteTask(item.id)}
          />
        )}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Encabezado superior */}
            <View style={styles.topBar}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>WORKSPACE · EXPO</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/guia')}
                style={styles.guidePill}
              >
                <Text style={styles.guidePillText}>Guía ↗</Text>
              </Pressable>
            </View>

            <Text style={styles.title}>Mis tareas</Text>
            <Text style={styles.subtitle}>
              Organizá pendientes y probá la sincronización con la API.
            </Text>

            {/* Resumen + barra de avance */}
            <View style={styles.summaryCard}>
              <View style={styles.metricsRow}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>{total}</Text>
                  <Text style={styles.metricLabel}>Total</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricBox}>
                  <Text style={[styles.metricValue, styles.accentText]}>
                    {completed}
                  </Text>
                  <Text style={styles.metricLabel}>Hechas</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricBox}>
                  <Text style={styles.metricValue}>{pending}</Text>
                  <Text style={styles.metricLabel}>Pendientes</Text>
                </View>
              </View>

              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Progreso general</Text>
                <Text style={styles.progressPercent}>{progressPercent}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progressPercent}%` },
                  ]}
                />
              </View>
            </View>

            {/* Alta rápida de tarea */}
            <View style={styles.composerCard}>
              <Text style={styles.cardLabel}>AGREGAR TAREA</Text>
              <View style={styles.composerRow}>
                <TextInput
                  testID="new-task-input"
                  accessibilityLabel="Nombre de la nueva tarea"
                  placeholder="Ej.: Revisar documentación"
                  placeholderTextColor="#94A3B8"
                  value={newTitle}
                  onChangeText={setNewTitle}
                  editable={!submitting}
                  returnKeyType="done"
                  onSubmitEditing={() => void addTask()}
                  style={styles.input}
                />
                <Pressable
                  accessibilityRole="button"
                  testID="add-task-button"
                  disabled={submitting}
                  style={[
                    styles.primaryButton,
                    submitting && styles.buttonDisabled,
                  ]}
                  onPress={() => void addTask()}
                >
                  <Text style={styles.primaryButtonText}>
                    {submitting ? 'Guardando...' : 'Agregar'}
                  </Text>
                </Pressable>
              </View>
              {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
            </View>

            {/* Búsqueda, filtros y utilidades */}
            <View style={styles.controlsCard}>
              <Text style={styles.cardLabel}>FILTROS Y BÚSQUEDA</Text>
              <TextInput
                testID="search-input"
                accessibilityLabel="Buscar tareas"
                placeholder="Buscar por nombre..."
                placeholderTextColor="#94A3B8"
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                onSubmitEditing={() => Keyboard.dismiss()}
                style={[styles.input, styles.searchSpacing]}
              />

              <StatusTabs current={status} onChange={setStatus} />

              <View style={styles.toolbar}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.secondaryButton}
                  onPress={() => void loadTasks()}
                >
                  <Text style={styles.secondaryButtonText}>
                    ↻ Recargar datos
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  testID="simulate-error-button"
                  style={styles.warningButton}
                  onPress={() => void loadTasks(true)}
                >
                  <Text style={styles.warningButtonText}>
                    ⚠ Simular error API
                  </Text>
                </Pressable>
              </View>
            </View>

            {error ? (
              <Text accessibilityRole="alert" style={styles.errorBox}>
                {error}
              </Text>
            ) : null}

            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator color="#2563EB" size="large" />
                <Text style={styles.loadingText}>Consultando tareas…</Text>
              </View>
            ) : (
              <View style={styles.listHeadingRow}>
                <Text style={styles.listHeading}>Listado</Text>
                <Text style={styles.listCount}>
                  {visibleTasks.length}{' '}
                  {visibleTasks.length === 1 ? 'resultado' : 'resultados'}
                </Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Sin tareas por acá</Text>
              <Text style={styles.emptySubtitle}>
                No hay tareas para mostrar con estos filtros.
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          <Text style={styles.footer}>
            EDI · Desarrollo de Software Multiplataforma · Auditoría técnica
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },
  listContainer: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 56,
    flexGrow: 1,
  },
  headerBlock: {
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    backgroundColor: '#DBEAFE',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#1D4ED8',
  },
  guidePill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  guidePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#64748B',
    marginTop: -8,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5EAF2',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
  },
  accentText: {
    color: '#2563EB',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563EB',
  },
  progressTrack: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 999,
  },
  composerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5EAF2',
  },
  controlsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5EAF2',
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: '#475569',
    marginBottom: 10,
  },
  composerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
    minWidth: 0,
  },
  searchSpacing: {
    flex: undefined,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  feedback: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  toolbar: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  warningButton: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  warningButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    color: '#991B1B',
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    fontWeight: '700',
  },
  loadingBox: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  listHeadingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: -4,
  },
  listHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  listCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E5EAF2',
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    paddingTop: 28,
  },
});