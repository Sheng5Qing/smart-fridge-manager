import * as FileSystem from 'expo-file-system/legacy';

export interface VisionResult {
  name: string;
  quantity: string;
  expiryDate: string;
  category: string;
}

const SYSTEM_PROMPT = `你是一个食材识别助手。用户会发送食材或食品包装的照片，你需要识别并提取以下信息，以JSON格式返回：

{
  "name": "食材名称（中文）",
  "quantity": "规格/数量（如250ml、6个、500g）",
  "expiryDate": "到期日（YYYY-MM-DD格式，如果看不清或不存在则返回空字符串）",
  "category": "分类（从以下选择：蔬果、乳制品、肉类、零食、饮品、调味料、主食、冷冻食品、其他）"
}

注意：
- 名称必须是中文，如果包装上是英文品牌名也请翻译或保留原名
- 如果是没有包装的食材（如鸡蛋、蔬菜），直接识别食材本身
- 如果看不到保质期信息，expiryDate 返回空字符串
- 只返回JSON，不要返回其他内容`;

export async function recognizeWithVLM(
  imageUri: string,
  apiKey: string,
  apiEndpoint?: string,
  model?: string,
): Promise<VisionResult> {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: 'base64' as any,
  });

  const endpoint = apiEndpoint || 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
  const modelName = model || 'qwen-vl-max-latest';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${base64}` },
            },
            { type: 'text', text: '请识别这张图片中的食材信息' },
          ],
        },
      ],
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    // Show truncated error for readability
    const shortError = errorText.length > 200 ? errorText.slice(0, 200) + '...' : errorText;
    throw new Error(`API错误(${response.status}) 模型:${modelName}\n${shortError}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content ?? '';

  // Extract JSON from response (handle markdown code blocks)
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
