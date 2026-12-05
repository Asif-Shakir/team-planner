'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { createTaskRepository } from '@/data/create-task-repository';
import { createFilterStores, type FilterStores } from '@/data/filter-store';
import { createBrowserStorage } from '@/data/key-value-storage';
import { createRoleStore, type RoleStore } from '@/data/role-store';
import type { Role } from '@/domain/permissions';
import { useRole } from './hooks/useRole';
import { useTaskBoard, type TaskBoard } from './hooks/useTaskBoard';
import { TaskService } from './task-service';

export interface TaskPlannerDependencies {
  service: TaskService;
  roleStore: RoleStore;
  filterStores: FilterStores;
}

interface TaskPlannerValue {
  selectedRole: Role;
  setSelectedRole: (role: Role) => void;
  filterStores: FilterStores;
  board: TaskBoard;
}

const TaskPlannerContext = createContext<TaskPlannerValue | null>(null);

function createDefaultDependencies(): TaskPlannerDependencies {
  const storage = createBrowserStorage();
  return {
    service: new TaskService(createTaskRepository()),
    roleStore: createRoleStore(storage),
    filterStores: createFilterStores(storage),
  };
}

export function TaskPlannerProvider({
  children,
  dependencies,
}: {
  children: ReactNode;
  dependencies?: TaskPlannerDependencies;
}) {
  const [{ service, roleStore, filterStores }] = useState(
    () => dependencies ?? createDefaultDependencies(),
  );
  const { role, setRole } = useRole(roleStore);
  const board = useTaskBoard(service);

  return (
    <TaskPlannerContext
      value={{ selectedRole: role, setSelectedRole: setRole, filterStores, board }}
    >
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
