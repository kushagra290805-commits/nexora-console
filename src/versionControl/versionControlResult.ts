export interface VersionControlResult<T = void> {
  success: boolean;
  data?: T;
  errors?: string[];
}

export interface RepositoryStatus {
  isInitialized: boolean;
  currentBranch: string;
  modifiedFiles: string[];
  stagedFiles: string[];
  untrackedFiles: string[];
  isDirty: boolean;
}

export interface BranchInfo {
  name: string;
  isCurrent: boolean;
  commitId: string;
}
