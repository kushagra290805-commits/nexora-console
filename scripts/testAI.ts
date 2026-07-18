import { aiCommands } from '../src/commands/aiCommands';
import { useAIStore } from '../src/stores/aiStore';
import { PROVIDER_REGISTRY } from '../src/ai/registry/providerRegistry';
import { MODEL_REGISTRY } from '../src/ai/registry/modelRegistry';
import { AGENT_REGISTRY } from '../src/ai/agents/agentRegistry';
import '../src/ai/index'; // Init registry

async function testAI() {
  console.log('\n=== Testing AI Orchestration Foundation ===');
  
  console.log(`Registered Providers: ${PROVIDER_REGISTRY.list().join(', ')}`);
  console.log(`Registered Agents: ${AGENT_REGISTRY.list().map(a => a.id).join(', ')}`);
  console.log(`Registered Models (Anthropic): ${MODEL_REGISTRY.listByProvider('anthropic').map(m => m.id).join(', ')}`);

  console.log('\n1. Test Task Planner (Architecture Request)');
  let result = await aiCommands.executeAITask('Please generate a microservice architecture for my app');
  console.log(`Task Result: ${result.success}`);
  if (result.response) {
    console.log(`Response Text: ${result.response.text}`);
    console.log(`Cost: $${result.response.usage.estimatedCostUsd}`);
  }

  console.log('\n2. Test Task Planner (Content Request)');
  result = await aiCommands.executeAITask('Write a compelling hero section title for a SaaS product');
  console.log(`Task Result: ${result.success}`);
  if (result.response) {
    console.log(`Response Text: ${result.response.text}`);
  }

  console.log('\n3. Switch Provider to Anthropic');
  aiCommands.switchProvider('anthropic');
  console.log(`Active Provider: ${useAIStore.getState().activeProvider}`);

  console.log('\n4. Execute Task with Anthropic');
  result = await aiCommands.executeAITask('Review my code for security flaws');
  console.log(`Task Result: ${result.success}`);
  if (result.response) {
    console.log(`Response Text: ${result.response.text}`);
  }

  console.log('\n5. Validate AI Store Usage');
  const usage = useAIStore.getState().tokenUsage;
  console.log(`Total Prompts: ${usage.promptTokens}, Completions: ${usage.completionTokens}`);
  console.log(`Total Estimated Cost: $${usage.estimatedCostUsd}`);
  console.log(`History Length: ${useAIStore.getState().responseHistory.length}`);
}

testAI();
