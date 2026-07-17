import { useProjectStore } from '../stores/projectStore';

export const projectCommands = {
  selectProject: (id: string | null) => {
    useProjectStore.getState().setSelectedProject(id);
  }
};
