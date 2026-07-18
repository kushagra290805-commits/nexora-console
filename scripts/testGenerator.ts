import { MOCK_ARCHITECTURES } from '../src/mocks/mockArchitectures';
import { generationPipeline } from '../src/generator/generationPipeline';
import type { GenerationContext } from '../src/generator/generationContext';
import type { BuilderDocument } from '../src/types/builder/builderNode';
import type { ProjectManifest } from '../src/types/architecture/projectManifest';

const createMockDocument = (title: string): BuilderDocument => ({
  id: 'root-doc',
  type: 'document',
  name: title,
  properties: {},
  children: [
    {
      id: 'page-1',
      type: 'page',
      name: 'Home',
      properties: { backgroundColor: '#ffffff' },
      children: [
        {
          id: 'hero-section',
          type: 'section',
          name: 'Hero',
          properties: { padding: '40px' },
          children: [
            {
              id: 'heading-1',
              type: 'component',
              name: 'Heading',
              properties: { text: `Welcome to ${title}` },
              children: []
            }
          ]
        }
      ]
    }
  ]
});

const runTest = (arch: any, title: string) => {
  const manifest: ProjectManifest = {
    metadata: {
      id: `manifest-${title.replace(/\s+/g, '-')}`,
      name: title,
      description: 'Test',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    architecture: arch,
    framework: arch.frontendFramework,
    deploymentProfileId: 'test',
    schemaVersion: '1.0',
    capabilities: [],
    registryVersions: {},
    builderVersion: '1.0'
  };

  const context: GenerationContext = {
    architecture: arch,
    document: createMockDocument(title),
    manifest,
    resolvedCapabilities: []
  };

  const result1 = generationPipeline.execute(context);
  const result2 = generationPipeline.execute(context);

  console.log(`\n=== Testing Generation for ${title} ===`);
  console.log(`Success: ${result1.success}`);
  
  if (!result1.success) {
    console.log('Errors:', result1.diagnostics.errors);
  } else {
    // Verification of deterministic output
    const files1 = result1.rootDirectory?.flatten() || [];
    const files2 = result2.rootDirectory?.flatten() || [];
    
    // Check if files1 and files2 are identical in content
    let isDeterministic = files1.length === files2.length;
    if (isDeterministic) {
      for (let i = 0; i < files1.length; i++) {
        if (files1[i].path !== files2[i].path || files1[i].content !== files2[i].content) {
          isDeterministic = false;
          console.log(`Mismatch in file: ${files1[i].path}`);
          break;
        }
      }
    }

    console.log(`Deterministic: ${isDeterministic}`);
    console.log(`Files generated: ${files1.length}`);
    files1.forEach(f => console.log(` - ${f.path}`));
  }
};

runTest(MOCK_ARCHITECTURES.staticPortfolio, 'Static Portfolio');
runTest(MOCK_ARCHITECTURES.businessWebsite, 'Business Website');
runTest({ ...MOCK_ARCHITECTURES.erpWebsite, frontendFramework: 'odoo' }, 'Odoo ERP');

