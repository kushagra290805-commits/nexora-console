export class VersionComparisonEngine {
  public compare(targetType: string, baseVersionId: string, targetVersionId: string): any {
    // Mock diff generation
    return {
      targetType,
      baseVersionId,
      targetVersionId,
      diff: [
        { field: 'title', from: 'Old Title', to: 'New Title' },
        { field: 'description', from: 'Old Desc', to: 'New Desc' }
      ]
    };
  }
}

export const versionComparisonEngine = new VersionComparisonEngine();
