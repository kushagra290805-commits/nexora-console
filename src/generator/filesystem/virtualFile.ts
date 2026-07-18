export interface VirtualFile {
  path: string;
  name: string;
  content: string;
  encoding?: 'utf-8' | 'base64';
}
