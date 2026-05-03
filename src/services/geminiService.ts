import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const DEFAULT_MODEL = 'gemini-3.1-pro-preview';

export const geminiService = {
  async generateOutline(prompt: string, genre: string, structure: string = '三幕式'): Promise<string> {
    const systemInstruction = `你是一个资深的网文百万字大神编辑。请根据用户的想法、流派和所选的故事结构模板，生成一份详细的小说大纲。
要求包含：
1. 核心设定与金手指
2. 匹配【${structure}】结构的详细剧情节拍（包含各个阶段的关键转折）
3. 结局预测
流派：${genre}`;
    
    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: prompt,
        config: { systemInstruction },
      });
      return response.text || '';
    } catch (e) {
      console.error(e);
      throw new Error('AI 生成大纲失败，请重试。' + (e instanceof Error ? e.message : ''));
    }
  },

  async expandParagraph(
    prompt: string,
    context: { background: string; characters: string; settings?: string; worldSettings?: string; previousText: string; }
  ): Promise<string> {
    const systemInstruction = `你是一个顶级网文创作者。
当前故事背景与大纲：\n${context.background}
【必须遵循的设定档案】：
- 登场角色设定：\n${context.characters || '无特定角色设定'}
- 核心地点与物品设定：\n${context.settings || '无特定地点物品设定'}
- 世界观运行规则：\n${context.worldSettings || '无特定世界观规则'}

你的任务是根据用户的【核心意图】，撰写/扩写一段引人入胜的剧情（约200-500字）。
要求：
1. 描写细腻，包含环境渲染和人物动作心理。
2. 节奏紧凑，符合网络小说读者的爽感预期。
3. 严格遵循提供的设定档案，不得出现与已有角色人设、世界观规则相冲突的情节（避免OOC和结构性Bug）。
4. 承接前文：
${context.previousText ? `前文回顾：\n${context.previousText}` : '这是故事的开头。'}`;

    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: prompt,
        config: { systemInstruction },
      });
      return response.text || '';
    } catch (e) {
      console.error(e);
      throw new Error('AI 扩写失败，请重试。');
    }
  },

  async generateBeats(prompt: string, context: string): Promise<string> {
    const systemInstruction = `你是一位专业的小说大纲策划。请根据用户的需求和设定的上下文生成剧情节拍。
要求：只返回节拍板的文本内容本身，不要加入任何诸如“好的，这是你要的内容”或“点评”等对话内容，不要使用Markdown语法。`;
    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: `当前故事上下文：\n${context}\n\n请求：${prompt}`,
        config: { systemInstruction },
      });
      return response.text || '';
    } catch (e) {
      console.error(e);
      throw new Error('AI 生成节拍失败，请重试。');
    }
  },

  async generateDraft(prompt: string, context: string): Promise<string> {
    const systemInstruction = `你是一位顶级小说家。请根据用户提供的节拍板撰写小说草稿。
要求：
1. 你的输出只能包含纯粹的小说故事正文（剧情内容）。
2. **绝对不要**包含任何内部独白、评语、自我介绍或类似“这是一段情节：”的旁白。
3. **绝对不要**带上“【导演/编辑点评】”或类似的额外文字。`;
    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: `当前故事上下文：\n${context}\n\n请求：\n${prompt}`,
        config: { systemInstruction },
      });
      return response.text || '';
    } catch (e) {
      console.error(e);
      throw new Error('AI 生成草稿失败，请重试。');
    }
  },

  async chatWithDirector(
    userMessage: string,
    context: string,
    history: {role: 'user'|'ai', content: string}[]
  ): Promise<string> {
    const systemInstruction = `你是一位专门协助作者进行剧情推演和角色设定的“AI 小说导演”。
以下是当前故事的上下文信息（世界观、大纲、角色）：
---
${context}
---
请基于以上上下文，与作者展开对话。解答剧情疑点、提供脑洞、或者帮助梳理角色羁绊。语气要专业、有启发性。不要过多废话。`;

    try {
      const chat = ai.chats.create({
        model: DEFAULT_MODEL,
        config: {
            systemInstruction,
            temperature: 0.8
        }
      });
      // We need to pass history if possible, but the new SDK handles chats natively if we pass messages.
      // For simplicity in stateless mode, we can just send the history as a single prompt,
      // or map history to Content objects.
      const contents = history.map(msg => ({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));
      contents.push({ role: 'user', parts: [{ text: userMessage }]});

      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents,
        config: { systemInstruction, temperature: 0.8 }
      });
      return response.text || '';
    } catch (e) {
      console.error(e);
      throw new Error('AI 对话失败，请重试。');
    }
  },
  async extractCharacters(text: string): Promise<{ name: string; description: string }[]> {
    const systemInstruction = `你是一个精细的阅读助手。从下面的小说文本中提取出所有出场的角色，以JSON数组格式返回，包含 'name'（姓名）和 'description'（一段简短的外貌、性格或身份描述）。不要返回其他Markdown内容。`;
    
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: text,
        config: { 
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
      if (response.text) {
         try {
           return JSON.parse(response.text);
         } catch(e) {
           console.error("Parse JSON failed", e);
           return [];
         }
      }
      return [];
    } catch (e) {
      console.error(e);
      return [];
    }
  },
  
  async reviseText(textToRevise: string, command: string): Promise<string> {
    const systemInstruction = `你是一位小说润色专家。请根据用户的【改写指令】，重新改写下面提供的文本。
保持前后的连贯性，只返回改写后的文本。`;

    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: `待改写文本：\n${textToRevise}\n\n改写指令：\n${command}`,
        config: { systemInstruction },
      });
      return response.text || '';
    } catch (e) {
      console.error(e);
      throw new Error('AI 改写失败，请重试。');
    }
  },
  async analyzeChapter(content: string): Promise<{ tension: number, foreshadowings: string[], triples: string[] }> {
    const systemInstruction = `你是一位文学分析引擎。请分析提供的小说章节文本，返回一个JSON对象：
{
  "tension": 0到10之间的整数，代表本章的叙事张力与冲突程度,
  "foreshadowings": [提取出本章中新挖的坑、悬念、未解之谜或伏笔],
  "triples": ["实体A||关系||实体B", ...] 提取本章中核心的知识三元组，比如"主角||获得||神器"
}
不要返回其他Markdown内容。`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: content,
        config: { 
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
      if (response.text) {
         try {
           return JSON.parse(response.text);
         } catch(e) {
           console.error("Parse JSON failed", e);
           return { tension: 0, foreshadowings: [], triples: [] };
         }
      }
      return { tension: 0, foreshadowings: [], triples: [] };
    } catch (e) {
      console.error(e);
      throw new Error('AI 分析失败，请重试。');
    }
  },

  async checkCharacterConsistency(content: string, characters: {name: string, description: string}[]): Promise<{inconsistencies: string[], comment: string}> {
    const charsContext = characters.map(c => `${c.name}: ${c.description}`).join('; ');
    const systemInstruction = `你是一位小说剧情逻辑校对专家（人设审查员）。
请阅读作者刚刚撰写的本章节内容，并结合下发的【角色设定档案】，审查章节内容中是否出现了“OOC”（角色行为、外貌、语气与设定不符）的情况。
返回格式为JSON：
{
  "inconsistencies": ["如果发现冲突，提取具体的冲突点描述。例如：'主角在设定档案中性格设定是社恐，但在本段落中表现得极其外向并且主动敬酒。'"],
  "comment": "对本段落中角色塑造的整体总结和建议"
}
如果没有冲突，inconsistencies应该为空数组。不要返回其他Markdown内容。`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `【角色设定档案】：\n${charsContext}\n\n【本章内容】：\n${content}`,
        config: { 
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
      if (response.text) {
         try {
           return JSON.parse(response.text);
         } catch(e) {
           console.error("Parse JSON failed", e);
           return { inconsistencies: [], comment: '解析失败' };
         }
      }
      return { inconsistencies: [], comment: '' };
    } catch (e) {
      console.error(e);
      return { inconsistencies: [], comment: '检测失败' };
    }
  },

  async brainstormPlot(context: {background: string, characters: string, settings: string, previousText: string}): Promise<string[]> {
    const systemInstruction = `你是一位创意无穷的小说剧情策划。当作者“卡文”时，你需要根据小说的背景、角色、设定以及前文，推演出3种截然不同、让人意想不到但又符合逻辑的后续情节走向。
返回格式为JSON：
{
  "ideas": [
    "走向一：主角意外发现...导致...",
    "走向二：某个配角突然叛变，因为...",
    "走向三：旧的设定（如某个物品）发生异变，引发了..."
  ]
}
每个走向控制在50-100字左右。不要返回其他Markdown内容。`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `【故事背景】：\n${context.background}\n【角色设定】：\n${context.characters}\n【核心设定】：\n${context.settings}\n【前文内容】：\n${context.previousText}`,
        config: { 
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
      if (response.text) {
         try {
           const res = JSON.parse(response.text);
           return res.ideas || [];
         } catch(e) {
           console.error("Parse JSON failed", e);
           return [];
         }
      }
      return [];
    } catch (e) {
      console.error(e);
      throw new Error('AI 脑暴失败，请重试。');
    }
  },

  async detectAIStyle(content: string, previousContext: string): Promise<{ score: number; comment: string }> {
    const systemInstruction = `你是一位文学风格鉴定专家。请分析给定章节文本，对比前文设定和风格指纹，判断当前文本是否存在严重的“机器生成味（AI味）”或脱离作者原本行文风格。
返回格式为JSON：
{
  "score": 0到100的整数，表示风格的一致性比例(越高越像真人作者的原生风格，越低"机器味"越重),
  "comment": "简短的评价和建议，比如指出重复的句式、过度华丽的修辞等"
}
不要返回其他Markdown内容。`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `前文及设定参考：\n${previousContext}\n\n待分析本章文本：\n${content}`,
        config: { 
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
      if (response.text) {
         try {
           return JSON.parse(response.text);
         } catch(e) {
           console.error("Parse JSON failed", e);
           return { score: 100, comment: '解析失败' };
         }
      }
      return { score: 100, comment: '' };
    } catch (e) {
      console.error(e);
      return { score: 100, comment: '检测失败' };
    }
  }
};
