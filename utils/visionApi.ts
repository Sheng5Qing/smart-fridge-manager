import * as FileSystem from 'expo-file-system/legacy';

export interface VisionResult {
  name: string;
  quantity: string;
  expiryDate: string;
  category: string;
}

export type AIProvider = 'dashscope' | 'mimo';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  endpoint?: string;
  model?: string;
}

const PROVIDER_DEFAULTS: Record<AIProvider, { endpoint: string; model: string }> = {
  dashscope: {
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    model: 'qwen-vl-max',
  },
  mimo: {
    endpoint: 'http://model.mify.ai.srv/v1/chat/completions',
    model: 'xiaomi/mimo-v2-omni',
  },
};

const SYSTEM_PROMPT = 'You are a food recognition assistant. The user sends a photo of food or food packaging. Identify and return JSON with these fields: {"name":"food name in Chinese","quantity":"spec/amount like 250ml or 6个","expiryDate":"expiry date in YYYY-MM-DD or empty string if not visible","category":"one of: 蔬果,乳制品,肉类,零食,饮品,调味料,主食,冷冻食品,其他"}. If the item has no packaging (like eggs or vegetables), identify the food itself. Return ONLY valid JSON, nothing else.';

export async function recognizeWithVLM(
  imageUri: string,
  config: AIConfig,
): Promise<VisionResult> {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: 'base64' as any,
  });

  const defaults = PROVIDER_DEFAULTS[config.provider];
  const endpoint = config.endpoint || defaults.endpoint;
  const model = config.model || defaults.model;

  const body: any = {
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:image/jpeg;base64,${base64}` },
          },
          { type: 'text', text: 'Identify the food item in this image' },
        ],
      },
    ],
  };

  // MiMo uses max_completion_tokens, DashScope uses max_tokens
  if (config.provider === 'mimo') {
    body.max_completion_tokens = 1024;
  } else {
    body.max_tokens = 500;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    const shortError = errorText.length > 200 ? errorText.slice(0, 200) + '...' : errorText;
    throw new Error(`API错误(${response.status}) ${model}\n${shortError}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content ?? '';

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('AI未返回有效的识别结果');
  }

  const parsed = JSON.parse(jsonMatch[0]);
  return {
    name: parsed.name || '',
    quantity: parsed.quantity || '',
    expiryDate: parsed.expiryDate || '',
    category: parsed.category || '其他',
  };
}
