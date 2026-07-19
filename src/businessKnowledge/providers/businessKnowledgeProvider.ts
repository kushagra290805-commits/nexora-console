import type { BusinessKnowledgeContext } from '../businessKnowledgeContext';

export interface IBusinessKnowledgeProvider {
  id: string;
  name: string;
  
  discoverBusiness(context: BusinessKnowledgeContext): Promise<Record<string, any>>;
  discoverAssets(context: BusinessKnowledgeContext): Promise<any[]>;
  discoverContacts(context: BusinessKnowledgeContext): Promise<Record<string, any>>;
  discoverLocation(context: BusinessKnowledgeContext): Promise<Record<string, any>>;
  discoverSocialLinks(context: BusinessKnowledgeContext): Promise<Record<string, any>>;
}
