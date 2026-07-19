const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '../src');

// Files that I will manually rewrite. Don't strip them so I can see what was there or I will overwrite them myself.
const skipFiles = [
  'AppLayout.tsx',
  'Sidebar.tsx',
  'Header.tsx',
  'Dashboard.tsx',
  'Projects.tsx',
  'ProjectDetail.tsx',
  'Button.tsx',
  'Card.tsx',
  'Badge.tsx',
  'StatusChip.tsx',
  'Progress.tsx',
  'Timeline.tsx',
  'Tabs.tsx',
  'Dialog.tsx',
  'Drawer.tsx',
  'CommandPalette.tsx',
  'Skeleton.tsx',
  'EmptyState.tsx',
  'LifecycleTimeline.tsx',
  'GenerationMonitor.tsx',
  'OperationsPanel.tsx',
  'WorkspaceView.tsx',
  'Settings.tsx'
];

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      if (skipFiles.includes(path.basename(fullPath))) continue;

      let content = fs.readFileSync(fullPath, 'utf8');
      
      // Remove generic tailwind className="p-4 flex ..."
      content = content.replace(/className="[^"]*"/g, '');
      
      // Remove generic tailwind className={\`...\`}
      // This is a naive regex but works for most simple cases
      content = content.replace(/className=\{`[^`]*`\}/g, '');
      
      // Remove clsx/twMerge imports
      content = content.replace(/import \{ clsx[^;]+;/g, '');
      content = content.replace(/import \{ twMerge[^;]+;/g, '');
      content = content.replace(/import \{ cn \}[^;]+;/g, '');

      // Remove any leftover className={cn(...)} calls naively
      content = content.replace(/className=\{cn\([^)]+\)\}/g, '');
      
      fs.writeFileSync(fullPath, content);
    }
  }
}

processDir(srcDir);
console.log('Tailwind classes stripped from non-core files.');
