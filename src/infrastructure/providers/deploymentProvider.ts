export interface IDeploymentProvider {
  id: string;
  name: string;
  type: 'frontend' | 'backend' | 'database' | 'storage' | 'fullstack';
  
  prepareDeployment(): Promise<boolean>;
  validateDeployment(): Promise<string[]>;
  estimateCost(): number;
  supportedFeatures(): string[];
}
