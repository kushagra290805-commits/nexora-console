import type { VirtualDirectory } from './virtualDirectory';

export interface IFileWriter {
  writeDirectory(dir: VirtualDirectory, destinationPath: string): Promise<void>;
}

export class MockFileWriter implements IFileWriter {
  async writeDirectory(dir: VirtualDirectory, destinationPath: string): Promise<void> {
    console.log(`[MockFileWriter] Would write virtual directory '${dir.name}' to ${destinationPath}`);
    const files = dir.flatten();
    files.forEach(f => {
      console.log(`- ${f.path} (${f.content.length} bytes)`);
    });
  }
}
