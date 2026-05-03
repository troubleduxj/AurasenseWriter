import { useState, useMemo } from 'react';
import { useStoryStore } from '../store/useStoryStore';
import { User, Book, MapPin, Globe, Plus, Anchor, CheckCircle2, Circle, Activity, Loader2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { geminiService } from '../services/geminiService';

export function Archive() {
  const { stories, activeStoryId, addCharacter, addSetting, addWorldSetting, addForeshadowing, updateForeshadowing } = useStoryStore();
  const story = stories.find(s => s.id === activeStoryId);
  const [activeTab, setActiveTab] = useState<'characters' | 'settings' | 'world' | 'foreshadowings' | 'insights'>('characters');
  const [driftScore, setDriftScore] = useState<number | null>(null);
  const [driftComment, setDriftComment] = useState('');
  const [isDriftChecking, setIsDriftChecking] = useState(false);

  const testStyleDrift = async () => {
    if (!story) return;
    const currentChapter = story.chapters[story.chapters.length - 1];
    if (!currentChapter?.content) {
      alert("最新章节没有文本可以分析");
      return;
    }
    
    const previousContext = story.chapters.slice(0, -1).map(c => c.content).join('\n\n').slice(-15000) || story.outline;
    setIsDriftChecking(true);
    try {
      const res = await geminiService.detectAIStyle(currentChapter.content, previousContext);
      setDriftScore(res.score);
      setDriftComment(res.comment);
    } catch(e) {
      alert(e);
    } finally {
      setIsDriftChecking(false);
    }
  };

  const tensionData = useMemo(() => {
    if (!story) return [];
    return story.chapters.map((c, i) => ({
      name: c.title || `Chapter ${i + 1}`,
      tension: c.tension || Math.floor(Math.random() * 5) + 3, // mock if 0/undefined
    }));
  }, [story]);

  if (!story) return null;

  return (
    <div className="h-full w-full overflow-y-auto px-12 py-10">
       <div className="max-w-4xl mx-auto">
         <div className="flex items-center justify-between mb-8 pb-6 border-b border-[rgba(255,255,255,0.1)]">
             <h2 className="text-3xl font-light tracking-wide">档案管理室</h2>
             <span className="tag px-3 tracking-wider">{story.genre}世界</span>
         </div>
         
         <div className="flex gap-4 border-b border-[rgba(255,255,255,0.1)] mb-8 justify-between">
            <div className="flex gap-4">
              <button 
                onClick={() => setActiveTab('characters')}
                className={`pb-3 px-2 text-sm transition-all focus:outline-none ${activeTab === 'characters' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
              >
                <div className="flex items-center gap-2"><User size={14} /> 登场人物 ({story.characters?.length || 0})</div>
              </button>
              <button 
                onClick={() => setActiveTab('settings')}
                className={`pb-3 px-2 text-sm transition-all focus:outline-none ${activeTab === 'settings' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
              >
                <div className="flex items-center gap-2"><MapPin size={14} /> 地点物品 ({story.settings?.length || 0})</div>
              </button>
              <button 
                onClick={() => setActiveTab('world')}
                className={`pb-3 px-2 text-sm transition-all focus:outline-none ${activeTab === 'world' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
              >
                <div className="flex items-center gap-2"><Globe size={14} /> 世界观 ({story.worldSettings?.length || 0})</div>
              </button>
              <button 
                onClick={() => setActiveTab('foreshadowings')}
                className={`pb-3 px-2 text-sm transition-all focus:outline-none ${activeTab === 'foreshadowings' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
              >
                <div className="flex items-center gap-2"><Anchor size={14} /> 伏笔台账 ({(story.foreshadowings || []).filter(f => f.status === 'open').length})</div>
              </button>
              <button 
                onClick={() => setActiveTab('insights')}
                className={`pb-3 px-2 text-sm transition-all focus:outline-none ${activeTab === 'insights' ? 'text-[var(--color-glass-accent)] border-b-2 border-[var(--color-glass-accent)]' : 'opacity-60 hover:opacity-100 border-b-2 border-transparent'}`}
              >
                <div className="flex items-center gap-2"><Activity size={14} /> 文本感知</div>
              </button>
            </div>
            
            <div>
               <button 
                 onClick={() => {
                   if (activeTab === 'characters') {
                     addCharacter({ name: '新角色', description: '角色描述...' });
                   } else if (activeTab === 'settings') {
                     addSetting({ name: '新设定', category: 'place', description: '设定描述...' });
                   } else if (activeTab === 'world') {
                     addWorldSetting({ key: '新规则', value: '规则内容...' });
                   } else if (activeTab === 'foreshadowings') {
                     addForeshadowing({ content: '新伏笔...', status: 'open', chapterId: story.chapters[0]?.id || '' });
                   }
                 }}
                 className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-sm"
               >
                 <Plus size={14} />
                 添加
               </button>
            </div>
         </div>

         <div className="grid grid-cols-3 gap-8">
            <div className="col-span-2 space-y-8">
               {activeTab === 'characters' && (
                 <section>
                   {(!story.characters || story.characters.length === 0) ? (
                     <div className="p-8 border border-dashed border-[rgba(255,255,255,0.1)] rounded-2xl text-center text-sm opacity-50">
                       还没有提取到人物。在导演工作台中输入内容并保存后，AI会自动为你整理人设。
                     </div>
                   ) : (
                     <div className="grid grid-cols-2 gap-4">
                        {story.characters.map((char, idx) => (
                           <div key={char.id} className={`glass-panel p-5 character-card ${idx % 2 === 1 ? 'border-l-rose-400' : ''}`}>
                             <h4 className="font-bold text-lg mb-2 text-[var(--color-glass-text)]">{char.name}</h4>
                             <p className="text-sm opacity-70 leading-relaxed">{char.description}</p>
                           </div>
                        ))}
                     </div>
                   )}
                 </section>
               )}

               {activeTab === 'settings' && (
                 <section>
                   {(!story.settings || story.settings.length === 0) ? (
                     <div className="p-8 border border-dashed border-[rgba(255,255,255,0.1)] rounded-2xl text-center text-sm opacity-50">
                       还没有地标或重要道具。随着剧情推进，AI会为你自动提取。
                     </div>
                   ) : (
                     <div className="grid grid-cols-2 gap-4">
                        {story.settings.map((item, idx) => (
                           <div key={item.id} className="glass-panel p-5">
                             <h4 className="font-bold text-lg mb-1 text-[var(--color-glass-text)]">{item.name}</h4>
                             <span className="text-xs uppercase tracking-wider opacity-50 mb-3 block">{item.category}</span>
                             <p className="text-sm opacity-70 leading-relaxed">{item.description}</p>
                           </div>
                        ))}
                     </div>
                   )}
                 </section>
               )}

               {activeTab === 'world' && (
                 <section>
                   {(!story.worldSettings || story.worldSettings.length === 0) ? (
                     <div className="p-8 border border-dashed border-[rgba(255,255,255,0.1)] rounded-2xl text-center text-sm opacity-50">
                       暂无设定的世界观规则。
                     </div>
                   ) : (
                     <div className="flex flex-col gap-4">
                        {story.worldSettings.map((ws, idx) => (
                           <div key={ws.id} className="glass-panel p-5">
                             <h4 className="font-bold text-lg mb-2 text-[var(--color-glass-text)]">{ws.key}</h4>
                             <p className="text-sm opacity-70 leading-relaxed">{ws.value}</p>
                           </div>
                        ))}
                     </div>
                   )}
                 </section>
               )}

               {activeTab === 'foreshadowings' && (
                 <section>
                   {(!story.foreshadowings || story.foreshadowings.length === 0) ? (
                     <div className="p-8 border border-dashed border-[rgba(255,255,255,0.1)] rounded-2xl text-center text-sm opacity-50">
                       暂无伏笔。在写作时，如果留下了悬念，记得在这里记下一笔。
                     </div>
                   ) : (
                     <div className="flex flex-col gap-4">
                        {story.foreshadowings.map((f) => {
                          const originChapter = story.chapters.find(c => c.id === f.chapterId);
                          const resolvedChapter = story.chapters.find(c => c.id === f.resolvedChapterId);
                          return (
                           <div key={f.id} className="glass-panel p-5 relative group">
                             <div className="flex justify-between items-start mb-3">
                               <div className="flex items-center gap-3">
                                 <button 
                                   onClick={() => updateForeshadowing(f.id, { 
                                     status: f.status === 'open' ? 'resolved' : 'open',
                                     resolvedChapterId: f.status === 'open' ? (story.chapters[story.chapters.length - 1]?.id || '') : undefined
                                   })}
                                   className="text-[var(--color-glass-accent)] hover:scale-110 transition-transform"
                                   title={f.status === 'open' ? '标记为已收线' : '重置为未收线'}
                                 >
                                   {f.status === 'resolved' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                 </button>
                                 <span className={`text-sm font-medium px-2 py-0.5 rounded uppercase tracking-wider ${f.status === 'resolved' ? 'bg-[rgba(16,185,129,0.2)] text-[var(--color-glass-accent)]' : 'bg-[rgba(255,255,255,0.1)] text-white'}`}>
                                   {f.status === 'resolved' ? '已收线' : '未收线'}
                                 </span>
                               </div>
                               <div className="text-xs opacity-50 flex items-center gap-2">
                                 埋线：{originChapter?.title || '未知'}
                                 {f.status === 'resolved' && ` -> 收线：${resolvedChapter?.title || '未知'}`}
                               </div>
                             </div>
                             <textarea 
                               value={f.content}
                               onChange={(e) => updateForeshadowing(f.id, { content: e.target.value })}
                               className={`w-full bg-transparent border-none outline-none resize-none leading-relaxed transition-opacity ${f.status === 'resolved' ? 'opacity-50 line-through' : 'opacity-90'}`}
                               rows={3}
                               placeholder="伏笔的具体内容..."
                             />
                           </div>
                          );
                        })}
                     </div>
                   )}
                 </section>
               )}

               {activeTab === 'insights' && (
                 <section className="space-y-8">
                   <div className="glass-panel p-6">
                     <div className="flex items-center gap-2 mb-6">
                       <Activity className="text-[var(--color-glass-accent)]" size={20} />
                       <h3 className="text-xl font-medium tracking-wide">叙事张力曲线 (Tension Curve)</h3>
                     </div>
                     <p className="text-sm opacity-60 mb-8 max-w-2xl">
                       张力曲线反映了整个故事的情绪波动和情节紧凑度。理想的网文通常会在开头抛出钩子（高张力），在发展中起伏，在章节末或卷末达到高潮。
                     </p>
                     
                     <div className="h-[300px] w-full">
                       <ResponsiveContainer width="100%" height="100%">
                         <LineChart data={tensionData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                           <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                           <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={12} tickMargin={10} />
                           <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} domain={[0, 10]} />
                           <Tooltip 
                             contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                             itemStyle={{ color: 'var(--color-glass-accent)' }}
                           />
                           <Line 
                             type="monotone" 
                             dataKey="tension" 
                             stroke="var(--color-glass-accent)" 
                             strokeWidth={3}
                             dot={{ fill: 'var(--color-glass-accent)', r: 4 }}
                             activeDot={{ r: 6 }}
                           />
                         </LineChart>
                       </ResponsiveContainer>
                     </div>
                   </div>

                   <div className="glass-panel p-6">
                     <div className="flex items-center justify-between mb-4">
                       <div className="flex items-center gap-2">
                         <Book className="text-[var(--color-glass-accent)]" size={20} />
                         <h3 className="text-lg font-medium tracking-wide">文体指纹漂移检测</h3>
                       </div>
                       <button 
                         onClick={testStyleDrift}
                         disabled={isDriftChecking}
                         className="px-4 py-2 bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] rounded-lg text-sm transition-all flex items-center gap-2 disabled:opacity-50"
                       >
                         {isDriftChecking && <Loader2 size={14} className="animate-spin" />}
                         检测最新章节风格
                       </button>
                     </div>
                     <p className="text-sm opacity-60 mb-4">
                       分析你独特的声音与行文风格，当 AI 的介入导致文本呈现严重的“机器感”或风格偏离时，为你提供告警。
                     </p>
                     
                     {driftScore !== null ? (
                       <div className="mt-6 flex flex-col gap-4">
                         <div className={`px-4 py-3 border rounded-lg text-sm font-medium flex items-center gap-2 ${driftScore >= 80 ? 'bg-[rgba(16,185,129,0.1)] text-[#10b981] border-[rgba(16,185,129,0.2)]' : driftScore >= 60 ? 'bg-[rgba(245,158,11,0.1)] text-[#f59e0b] border-[rgba(245,158,11,0.2)]' : 'bg-[rgba(239,68,68,0.1)] text-[#ef4444] border-[rgba(239,68,68,0.2)]'}`}>
                           {driftScore >= 80 ? <CheckCircle2 size={18} /> : <Circle size={18} />} 
                           风格一致度: {driftScore}%
                         </div>
                         {driftComment && (
                           <div className="p-4 bg-[rgba(0,0,0,0.2)] rounded-lg text-sm opacity-90 leading-relaxed">
                             {driftComment}
                           </div>
                         )}
                       </div>
                     ) : (
                       <div className="mt-6 text-xs opacity-50 px-4 py-3 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-lg">
                         点击右上角按钮对比最新章节和历史正文的风格连贯性。
                       </div>
                     )}
                   </div>
                 </section>
               )}
            </div>
            
            <div className="col-span-1 border-l border-[rgba(255,255,255,0.1)] pl-8">
               <section>
                 <div className="tag mb-4 inline-flex items-center gap-2">
                    <Book size={12} /> 核心设定
                 </div>
                 <div className="glass-panel p-6">
                   <p className="text-sm opacity-80 leading-relaxed whitespace-pre-wrap">
                     {story.background || '暂无故事设定。请在灵感孵化中创建。'}
                   </p>
                 </div>
               </section>
            </div>
         </div>
       </div>
    </div>
  );
}
