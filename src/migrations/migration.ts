import type { ProjectManifest } from '../types/architecture/projectManifest';

export interface Migration {
  id: string;
  fromVersion: string;
  toVersion: string;
  description: string;
  execute: (manifest: ProjectManifest) => ProjectManifest;
}

export interface MigrationRunner {
  runMigrations: (manifest: ProjectManifest) => ProjectManifest;
}
