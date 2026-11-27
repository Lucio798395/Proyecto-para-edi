import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Task } from '../types/task';

interface TaskCardProps {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
}

export function TaskCard({ task, onToggle, onDelete }: TaskCardProps) {
  const priority = task.priority ?? 'media';
  const priorityLabel = String(priority).toUpperCase();
  const isHighPriority = String(priority).toLowerCase() === 'alta';

  return (
    <View style={[styles.card, task.completed && styles.completedCard]}>
      <View style={styles.header}>
        <Text style={[styles.title, task.completed && styles.completedText]}>
          {task.title}
        </Text>
      </View>

      {task.description ? (
        <Text style={[styles.description, task.completed && styles.completedText]}>
          {task.description}
        </Text>
      ) : null}

      <View style={styles.row}>
        <Text style={[styles.priority, isHighPriority && styles.high]}>
          {priorityLabel}
        </Text>
        <Text style={styles.dividerText}>·</Text>
        <Text style={styles.state}>
          {task.completed ? 'Completada' : 'Pendiente'}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.button} onPress={onToggle}>
          <Text style={styles.buttonText}>
            {task.completed ? 'Marcar pendiente' : 'Completar'}
          </Text>
        </Pressable>

        <Pressable style={[styles.button, styles.deleteButton]} onPress={onDelete}>
          <Text style={styles.deleteText}>Eliminar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  completedCard: {
    opacity: 0.75,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    flex: 1,
  },
  description: {
    fontSize: 14,
    color: '#475569',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#64748b',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priority: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb',
  },
  high: {
    color: '#dc2626',
  },
  dividerText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  state: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  button: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#eff6ff',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  deleteButton: {
    backgroundColor: '#fef2f2',
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#b91c1c',
  },
});