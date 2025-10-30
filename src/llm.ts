import { z } from 'zod';
import 'dotenv/config';

export type ModelProvider = 'openai' | 'gemini' | 'anthropic' | 'openrouter';

export type LlmConfig = {
  provider?: ModelProvider;
  model?: string;
  temperature?: number;
};

// Minimal interface to decouple from specific SDKs
export interface ChatModel {
  generate(prompt: string, system?: string): Promise<string>;
}

class OpenAIModel implements ChatModel {
  constructor(private readonly model: string, private readonly temperature: number) {}
  async generate(prompt: string, system?: string): Promise<string> {
    const { OpenAI } = await import('@langchain/openai');
    const chat = new OpenAI({
      model: this.model,
      temperature: this.temperature,
    });
    const res = await chat.invoke([
      system ? { role: 'system', content: system } : undefined,
      { role: 'user', content: prompt },
    ].filter(Boolean) as any);
    return typeof res === 'string' ? res : (res as any).content;
  }
}

class GeminiModel implements ChatModel {
  constructor(private readonly model: string, private readonly temperature: number) {}
  async generate(prompt: string, system?: string): Promise<string> {
    const { ChatGoogleGenerativeAI } = await import('@langchain/google-genai');
    const chat = new ChatGoogleGenerativeAI({
      model: this.model,
      temperature: this.temperature,
    });
    const res = await chat.invoke([
      system ? { role: 'system', content: system } : undefined,
      { role: 'user', content: prompt },
    ].filter(Boolean) as any);
    return typeof (res as any).content === 'string' ? (res as any).content : String((res as any).content);
  }
}

export function getChatModel(config: LlmConfig = {}): ChatModel {
  const provider: ModelProvider = (config.provider || (process.env.LLM_PROVIDER as ModelProvider) || 'gemini');
  const model = config.model || process.env.MODEL_NAME || 'gemini-2.5-flash';
  const temperature = config.temperature ?? 0.2;

  switch (provider) {
    case 'openai':
      return new OpenAIModel(model, temperature);
    case 'gemini':
      return new GeminiModel(model || 'gemini-2.5-flash', temperature);
    default:
      throw new Error(`Provider not implemented: ${provider}`);
  }
}


