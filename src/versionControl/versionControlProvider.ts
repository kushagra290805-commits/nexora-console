import type { VersionControlResult, RepositoryStatus, BranchInfo } from './versionControlResult';
import type { VersionControlSession } from './versionControlSession';
import type { CommitMetadata } from './models/commitMetadata';

export interface IVersionControlProvider {
  initializeRepository(session: VersionControlSession): Promise<VersionControlResult>;
  getRepositoryStatus(session: VersionControlSession): Promise<VersionControlResult<RepositoryStatus>>;
  stageChanges(session: VersionControlSession, paths: string[]): Promise<VersionControlResult>;
  commit(session: VersionControlSession, message: string, author: string, meta?: any): Promise<VersionControlResult<CommitMetadata>>;
  checkoutBranch(session: VersionControlSession, branchName: string): Promise<VersionControlResult>;
  createBranch(session: VersionControlSession, branchName: string): Promise<VersionControlResult>;
  listBranches(session: VersionControlSession): Promise<VersionControlResult<BranchInfo[]>>;
  viewHistory(session: VersionControlSession, limit?: number): Promise<VersionControlResult<CommitMetadata[]>>;
}
