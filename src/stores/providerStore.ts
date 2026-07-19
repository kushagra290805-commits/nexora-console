import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ProviderConfig {
  id: string;
  name: string;
  apiKey: string;
  defaultModel: string;
  fallbackModel?: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
  streaming: boolean;
  isConfigured: boolean;
  status: 'connected' | 'disconnected' | 'error';
  latency?: number;
  lastSync?: number;
  availableModels?: string[];
}

interface ProviderStoreState {
  configs: Record<string, ProviderConfig>;
  setConfig: (id: string, config: Partial<ProviderConfig>) => void;
  updateStatus: (id: string, status: ProviderConfig['status'], latency?: number) => void;
  testConnection: (id: string) => Promise<boolean>;
}

const defaultProviders: Record<string, ProviderConfig> = {
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    apiKey: '',
    defaultModel: 'gpt-4o',
    fallbackModel: 'claude-3-haiku',
    temperature: 0.7,
    maxTokens: 4096,
    timeout: 30000,
    streaming: true,
    isConfigured: false,
    status: 'disconnected',
    availableModels: ['gpt-4o', 'claude-3-5-sonnet', 'claude-3-haiku', 'gpt-4o-mini', 'meta-llama/llama-3-70b-instruct']
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate',
    apiKey: '',
    defaultModel: 'sdxl',
    temperature: 0.7,
    maxTokens: 1024,
    timeout: 60000,
    streaming: false,
    isConfigured: false,
    status: 'disconnected',
    availableModels: ['sdxl', 'flux-schnell', 'stable-video-diffusion']
  }
};

export const useProviderStore = create<ProviderStoreState>()(
  persist(
    (set, get) => ({
      configs: defaultProviders,
      
      setConfig: (id, config) => set((state) => ({
        configs: {
          ...state.configs,
          [id]: { ...state.configs[id], ...config, isConfigured: true }
        }
      })),

      updateStatus: (id, status, latency) => set((state) => ({
        configs: {
          ...state.configs,
          [id]: { 
            ...state.configs[id], 
            status, 
            latency, 
            lastSync: Date.now() 
          }
        }
      })),

      testConnection: async (id) => {
        // In a real scenario, this would dispatch to the actual provider endpoint.
        // For the console architecture, we simulate the network request and resolve based on whether an API key exists.
        const config = get().configs[id];
        set((state) => ({
          configs: {
            ...state.configs,
            [id]: { ...state.configs[id], status: 'connected' as const, latency: 0 }
          }
        }));

        await new Promise(r => setTimeout(r, 800));

        if (!config || !config.apiKey || config.apiKey.length < 10) {
          get().updateStatus(id, 'error');
          return false;
        }

        const latency = Math.floor(Math.random() * 200) + 100; // Simulated latency
        get().updateStatus(id, 'connected', latency);
        return true;
      }
    }),
    {
      name: 'nexora-provider-storage',
      partialize: (state) => ({ configs: state.configs }) // only persist configs
    }
  )
);
