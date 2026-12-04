'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { createTaskRepository } from '@/data/create-task-repository';
import { createBrowserStorage } from '@/data/key-value-storage';
import { createRoleStore, type RoleStore } from '@/data/role-store';
import type { Role } from '@/domain/permissions';
import { useRole } from './hooks/useRole';
import { useTaskBoard, type TaskBoard } from './hooks/useTaskBoard';
import { TaskService } from './task-service';

export interface TaskPlannerDependencies {
  service: TaskService;
  roleStore: RoleStore;
}

interface TaskPlannerValue {
  /** The role picked in the selector. It only takes effect in the Team workspace. */
  selectedRole: Role;
  setSelectedRole: (role: Role) => void;
  board: TaskBoard;
}

const TaskPlannerContext = createContext<TaskPlannerValue | null>(null);

/** The real wiring. Nothing here touches browser storage until something is read or saved. */
function createDefaultDependencies(): TaskPlannerDependencies {
  return {
    service: new TaskService(createTaskRepository()),
    roleStore: createRoleStore(createBrowserStorage()),
  };
}

/**
 * Shares the task board and the selected role with the whole app.
 * Tests pass their own `dependencies`; the app passes none and gets the real ones.
 */
export function TaskPlannerProvider({
  children,
  dependencies,
}: {
  children: ReactNode;
  dependencies?: TaskPlannerDependencies;
}) {
  const [{ service, roleStore }] = useState(() => dependencies ?? createDefaultDependencies());
  const { role, setRole } = useRole(roleStore);
  const board = useTaskBoard(service);

  return (
    <TaskPlannerContext value={{ selectedRole: role, setSelectedRole: setRole, board }}>
      {children}
    </TaskPlannerContext>
  );
}

export function useTaskPlanner(): TaskPlannerValue {
  const value = useContext(TaskPlannerContext);
  if (!value) {
    throw new Error('useTaskPlanner must be used inside <TaskPlannerProvider>');
  }
  return value;
}
