import type { VirtualFile } from './virtualFile';

export class VirtualDirectory {
  public files: Map<string, VirtualFile> = new Map();
  public directories: Map<string, VirtualDirectory> = new Map();

  constructor(public name: string, public path: string = '') {}

  addFile(file: VirtualFile): void {
    this.files.set(file.name, file);
  }

  addDirectory(dir: VirtualDirectory): void {
    this.directories.set(dir.name, dir);
  }

  getFile(name: string): VirtualFile | undefined {
    return this.files.get(name);
  }

  getDirectory(name: string): VirtualDirectory | undefined {
    return this.directories.get(name);
  }

  flatten(basePath: string = ''): VirtualFile[] {
    const allFiles: VirtualFile[] = [];
    const currentPath = basePath ? `${basePath}/${this.name}` : this.name;
    
    this.files.forEach(file => {
      allFiles.push({
        ...file,
        path: `${currentPath}/${file.name}`
      });
    });

    this.directories.forEach(dir => {
      allFiles.push(...dir.flatten(currentPath));
    });

    return allFiles;
  }
}
