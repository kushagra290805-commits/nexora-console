export type RuntimeState = 
  | 'Idle' 
  | 'Preparing' 
  | 'Installing' 
  | 'Starting' 
  | 'Running' 
  | 'Restarting' 
  | 'Stopping' 
  | 'Stopped'
  | 'Failed';

export type LogLevel = 'info' | 'warning' | 'error' | 'output';

export interface RuntimeLog {
  timestamp: string;
  level: LogLevel;
  message: string;
}

export interface RuntimeResult {
  success: boolean;
  port?: number;
  url?: string;
  processId?: string;
  errors?: string[];
}

export interface HealthStatus {
  isAlive: boolean;
  isPortReachable: boolean;
  isProcessRunning: boolean;
  isFrameworkReady: boolean;
  lastChecked: string;
}
