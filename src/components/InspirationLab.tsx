import { useState, useEffect, useRef } from 'react';
import { useStoryStore } from '../store/useStoryStore';
import { geminiService } from '../services/geminiService';
import { Sparkles, Loader2, ArrowRight, MessageSquare, BookOpen, Send } from 'lucide-react';

interface Props {
  onGoToDesk: () => void;
}

const GENRES = [
  '玄幻修真', '都市异能', '无限流', '赛博朋克', '科幻机甲', '甜宠言情'
];

const STRUCTURES = [
  '三幕式', '英雄之旅', '救猫咪', '起承转合', '快节奏网文爽文'
];

export function InspirationLab({ onGoToDesk }: Props) {
  const { stories, activeStoryId, updateStory } = useStoryStore();
  const story = stories.find(s => s.id === activeStoryId);

  // Use local state to handle editing, initialize from story
  const [prompt, setPrompt] = useState(story?.background || '');
  const [genre, setGenre] = useState(story?.genre || GENRES[0]);
  const [structure, setStructure] = useState(STRUCTURES[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'outline' | 'chat'>('outline');
  
  // Chat state
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (story) {
      setPrompt(story.background || '');
      setGenre(story.genre || GENRES[0]);
    }
  }, [story?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!story) return null;

  const handleGenerateOutline = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    
    try {
          updateStory({ background: prompt, genre });
          const outline = await geminiService.generateOutline(prompt, genre, structure);
          updateStory({ outline });
    } catch (e) {
      alert(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setMessages(prev => [...prev, {role: 'user', content: userMsg}]);
    setChatInput('');
    setIsChatting(true);
    
    try {
      // Very basic chat implementation using generateContent directly via service
      const charDescriptions = story.characters?.map(c => `${c.name}: ${c.description}`).join('; ') || '';
      const context = `故事背景：\n${story.background}\n大纲：\n${story.outline}\n角色：\n${charDescriptions}`;
      const aiResponse = await geminiService.chatWithDirector(userMsg, context, messages);
      setMessages(prev => [...prev, {role: 'ai', content: aiResponse}]);
    } catch (e) {
      alert(e);
      setMessages(prev => [...prev, {role: 'ai', content: '（思考中断，出错了）'}]);
    } finally {
      setIsChatting(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col items-center">
      <div className="w-full border-b border-[rgba(255,255,255,0.05)] bg-[rgba(0,0,0,0.2)] flex justify-center sticky top-0 z-10">
        <div className="max-w-4xl w-full flex gap-8 px-12 pt-4">
          <button 
            onClick={() => setActiveTab('outline')}
            className={`pb-4 px-2 text-sm transition-all focus:outline-none flex items-center gap-2 ${activeTab === 'outline' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
          >
            <BookOpen size={16} /> 脑洞与大纲
          </button>
          <button 
            onClick={() => setActiveTab('chat')}
            className={`pb-4 px-2 text-sm transition-all focus:outline-none flex items-center gap-2 ${activeTab === 'chat' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
          >
            <MessageSquare size={16} /> 剧本研讨会
          </button>
        </div>
      </div>

      <div className="flex-1 w-full overflow-y-auto px-6 py-8 flex flex-col items-center">
        {activeTab === 'outline' ? (
          <div className="max-w-3xl w-full">
            <h2 className="text-3xl font-light mb-2 tracking-wide">灵感演化纪元</h2>
            <p className="opacity-60 mb-10 text-sm">选择宏观结构模板，输入一句话脑洞，AI 帮你演化成整个世界。</p>
            
            <div className="glass-panel p-8 mb-8">
              <div className="tag mb-3 inline-block">流派选择</div>
              <div className="flex flex-wrap gap-2 mb-8">
                {GENRES.map(g => (
                  <button
                    key={g}
                    onClick={() => {
                      setGenre(g);
                      updateStory({ genre: g });
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                      genre === g
                      ? 'bg-[var(--color-glass-accent)] text-[rgba(0,0,0,0.8)]'
                      : 'bg-[rgba(255,255,255,0.05)] text-[var(--color-glass-text)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>

              <div className="tag mb-3 inline-block">结构骨架 (Macro Structure)</div>
              <div className="flex flex-wrap gap-2 mb-8">
                {STRUCTURES.map(s => (
                  <button
                    key={s}
                    onClick={() => setStructure(s)}
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
                      structure === s
                      ? 'bg-[var(--color-glass-accent)] text-[rgba(0,0,0,0.8)]'
                      : 'bg-[rgba(255,255,255,0.05)] text-[var(--color-glass-text)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="tag mb-3 inline-block">核心设定或脑洞</div>
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onBlur={() => updateStory({ background: prompt })}
                placeholder="例如：主角在火星种土豆，结果翻出来一个远古修仙者的遗迹..."
                className="director-input h-32 resize-none mb-8 text-sm"
              />

              <div className="flex justify-end">
                 <button
                  onClick={handleGenerateOutline}
                  disabled={isGenerating || !prompt.trim()}
                  className="flex items-center gap-2 px-6 py-3 bg-[var(--color-glass-accent)] text-[rgba(0,0,0,0.8)] rounded-full font-bold tracking-wide shadow-[0_0_20px_rgba(16,185,129,0.3)] disabled:opacity-50 transition-all hover:brightness-110"
                 >
                    {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                    一键生成世界大纲
                 </button>
              </div>
            </div>

            {story.outline && (
              <div className="glass-panel p-8 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
                <h3 className="text-xl font-medium mb-6 flex items-center gap-2 text-[var(--color-glass-accent)]">
                   <Sparkles size={20} />
                   演化大纲结论
                </h3>
                <div className="text-[14px] leading-[1.8] whitespace-pre-wrap text-[rgba(255,255,255,0.85)]">
                   {story.outline}
                </div>

                <div className="mt-8 flex justify-center">
                  <button
                    onClick={onGoToDesk}
                    className="flex items-center gap-2 px-8 py-4 bg-[rgba(255,255,255,0.1)] text-white border border-[rgba(255,255,255,0.2)] rounded-full font-medium tracking-wide hover:bg-[rgba(255,255,255,0.15)] transition-all hover:scale-105 active-glow"
                  >
                    前往导演工作台
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-4xl w-full h-[calc(100vh-200px)] flex flex-col glass-panel overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center opacity-50">
                  <MessageSquare size={48} className="mb-4 text-[var(--color-glass-accent)]" />
                  <p>在此与 AI 导演探讨剧情编排、人物羁绊或是伏笔设计。</p>
                  <p className="text-xs mt-2">（AI 已经读取了当前的世界观和大纲）</p>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-5 py-3 text-[14px] leading-[1.7] whitespace-pre-wrap ${
                    m.role === 'user' 
                      ? 'bg-[var(--color-glass-accent)] text-[rgba(0,0,0,0.8)] font-medium shadow-lg' 
                      : 'bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-[rgba(255,255,255,0.9)]'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {isChatting && (
                <div className="flex justify-start">
                  <div className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-2xl px-5 py-3 flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-[var(--color-glass-accent)]" />
                    <span className="text-sm opacity-70">导演思考中...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            
            <div className="p-4 border-t border-[rgba(255,255,255,0.05)] bg-[rgba(0,0,0,0.2)]">
              <div className="flex items-end gap-2 bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)] rounded-xl p-2 focus-within:border-[rgba(255,255,255,0.3)] transition-all">
                <textarea
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendChat();
                    }
                  }}
                  placeholder="询问 AI：接下来的悬念该怎么布置..."
                  className="flex-1 bg-transparent border-none outline-none resize-none max-h-32 text-sm p-2 text-white placeholder-[rgba(255,255,255,0.3)]"
                  rows={1}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = 'auto';
                    target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                  }}
                />
                <button
                  onClick={handleSendChat}
                  disabled={!chatInput.trim() || isChatting}
                  className="p-3 bg-[var(--color-glass-accent)] text-black rounded-lg disabled:opacity-50 hover:brightness-110 transition-all flex-shrink-0"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
