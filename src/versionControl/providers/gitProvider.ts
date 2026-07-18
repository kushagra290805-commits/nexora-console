import type { IVersionControlProvider } from '../versionControlProvider';
import type { VersionControlSession } from '../versionControlSession';
import type { VersionControlResult, RepositoryStatus, BranchInfo } from '../versionControlResult';
import type { CommitMetadata } from '../models/commitMetadata';

export class GitProvider implements IVersionControlProvider {
  // Mock internal state for the simulated Git provider
  private isInitialized = false;
  private currentBranch = 'main';
  private branches: Set<string> = new Set(['main']);
  private commits: CommitMetadata[] = [];
  private staged: string[] = [];
  private untracked: string[] = [];
  
  async initializeRepository(session: VersionControlSession): Promise<VersionControlResult> {
    session.log('git init');
    this.isInitialized = true;
    return { success: true };
  }

  async getRepositoryStatus(session: VersionControlSession): Promise<VersionControlResult<RepositoryStatus>> {
    session.log('git status');
    
    // If the session has a virtualRoot, simulate finding untracked/modified files
    if (session.context.virtualRoot) {
      const files = session.context.virtualRoot.flatten().map(f => f.path || f.name);
      // Simplify logic: anything not staged or committed is untracked
      this.untracked = files.filter(f => !this.staged.includes(f));
    }

    return {
      success: true,
      data: {
        isInitialized: this.isInitialized,
        currentBranch: this.currentBranch,
        modifiedFiles: [],
        stagedFiles: [...this.staged],
        untrackedFiles: [...this.untracked],
        isDirty: this.staged.length > 0 || this.untracked.length > 0
      }
    };
  }

  async stageChanges(session: VersionControlSession, paths: string[]): Promise<VersionControlResult> {
    session.log(`git add ${paths.join(' ')}`);
    
    // If 'all' is passed, stage all untracked
    if (paths.includes('*') || paths.includes('.')) {
      this.staged = [...new Set([...this.staged, ...this.untracked])];
      this.untracked = [];
    } else {
      for (const p of paths) {
        this.untracked = this.untracked.filter(u => u !== p);
        if (!this.staged.includes(p)) this.staged.push(p);
      }
    }
    return { success: true };
  }

  async commit(session: VersionControlSession, message: string, author: string, meta?: any): Promise<VersionControlResult<CommitMetadata>> {
    session.log(`git commit -m "${message}"`);
    
    if (this.staged.length === 0) {
      return { success: false, errors: ['Nothing to commit (working directory clean or no staged files)'] };
    }

    const commitId = Math.random().toString(16).slice(2, 10);
    const commit: CommitMetadata = {
      id: commitId,
      timestamp: new Date().toISOString(),
      author,
      message,
      relatedBuilderVersion: meta?.builderVersion,
      relatedManifestVersion: meta?.manifestVersion,
      relatedGenerationVersion: meta?.generationVersion
    };

    this.commits.push(commit);
    this.staged = []; // clear staged

    return { success: true, data: commit };
  }

  async checkoutBranch(session: VersionControlSession, branchName: string): Promise<VersionControlResult> {
    session.log(`git checkout ${branchName}`);
    if (!this.branches.has(branchName)) {
      return { success: false, errors: [`Branch ${branchName} does not exist.`] };
    }
    this.currentBranch = branchName;
    return { success: true };
  }

  async createBranch(session: VersionControlSession, branchName: string): Promise<VersionControlResult> {
    session.log(`git checkout -b ${branchName}`);
    if (this.branches.has(branchName)) {
      return { success: false, errors: [`Branch ${branchName} already exists.`] };
    }
    this.branches.add(branchName);
    this.currentBranch = branchName;
    return { success: true };
  }

  async listBranches(session: VersionControlSession): Promise<VersionControlResult<BranchInfo[]>> {
    session.log('git branch');
    const branchInfos: BranchInfo[] = Array.from(this.branches).map(b => ({
      name: b,
      isCurrent: b === this.currentBranch,
      commitId: this.commits.length > 0 ? this.commits[this.commits.length - 1].id : ''
    }));
    return { success: true, data: branchInfos };
  }

  async viewHistory(session: VersionControlSession, limit?: number): Promise<VersionControlResult<CommitMetadata[]>> {
    session.log('git log');
    let history = [...this.commits].reverse();
    if (limit) history = history.slice(0, limit);
    return { success: true, data: history };
  }
}
