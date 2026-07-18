import { ideManager } from '../ide/ideManager';

export const ideCommands = {
  connectIDE: async (providerId: string) => {
    return await ideManager.connect(providerId);
  },

  disconnectIDE: async () => {
    return await ideManager.disconnect();
  },

  openWorkspace: async () => {
    return await ideManager.openWorkspace();
  },

  synchronizeWorkspace: async () => {
    return await ideManager.synchronizeWorkspace();
  }
};
