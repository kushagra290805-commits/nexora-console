export class EnvironmentGenerator {
  public generate(exportProfile: string): Record<string, string> {
    const env: Record<string, string> = {
      'NODE_ENV': 'production',
      'NEXT_PUBLIC_APP_VERSION': '1.0.0'
    };

    if (exportProfile === 'odoo') {
      env['ODOO_URL'] = 'http://localhost:8069';
    }

    return env;
  }
}

export const environmentGenerator = new EnvironmentGenerator();
