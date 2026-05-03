import { useState, useEffect, useRef } from 'react';
import { useStoryStore } from '../store/useStoryStore';
import { geminiService } from '../services/geminiService';
import { Save, Loader2, Sparkles, User, MapPin, Globe, Maximize2, Minimize2, BarChart2, X, Target, History, Scissors, Trash2, Camera, Headphones, Palette } from 'lucide-react';
import { useWhiteNoise } from '../hooks/useWhiteNoise';

export function DirectorDesk() {
  const { stories, activeStoryId, activeChapterId, updateChapter, addCharacter, addScrap, deleteScrap, saveSnapshot } = useStoryStore();
  const story = stories.find(s => s.id === activeStoryId);
  const currentChapter = story?.chapters.find(c => c.id === activeChapterId) || story?.chapters[0];
  
  const [content, setContent] = useState(currentChapter?.content || '');
  const [summary, setSummary] = useState(currentChapter?.summary || '');
  const [editorMode, setEditorMode] = useState<'content' | 'summary'>('content');
  const [command, setCommand] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [activeTab, setActiveTab] = useState<'characters' | 'settings' | 'world' | 'foreshadowing' | 'history' | 'scraps'>('characters');
  const [brainstormResult, setBrainstormResult] = useState<string[] | null>(null);
  const [consistencyResult, setConsistencyResult] = useState<{inconsistencies: string[], comment: string} | null>(null);
  
  const [theme, setTheme] = useState<'default' | 'cyberpunk' | 'xianxia'>('default');
  const [dailyGoal, setDailyGoal] = useState(() => parseInt(localStorage.getItem('dailyGoal') || '3000'));
  const { activeNoise, toggleNoise } = useWhiteNoise();

  useEffect(() => {
    document.body.className = theme === 'default' ? '' : `theme-${theme}`;
  }, [theme]);

  const handleDailyGoalChange = (val: string) => {
    const num = parseInt(val);
    if (!isNaN(num) && num > 0) {
      setDailyGoal(num);
      localStorage.setItem('dailyGoal', num.toString());
    }
  };
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  // Sync state if it changes externally or user switches chapter
  useEffect(() => {
    if (currentChapter) {
      setContent(currentChapter.content);
      setSummary(currentChapter.summary || '');
    }
  }, [currentChapter?.id]);

  if (!story || !currentChapter) return null;

  const handleSave = () => {
    if (currentChapter) {
      updateChapter(currentChapter.id, { content, summary });
      if (editorMode === 'content') {
         extractCharacters(content);
      }
    }
  };

  const extractCharacters = async (text: string) => {
    if (!text.trim()) return;
    try {
      const chars = await geminiService.extractCharacters(text);
      if (chars && chars.length > 0) {
        chars.forEach(c => {
          if (!story.characters.find(sc => sc.name === c.name)) {
            addCharacter({ name: c.name, description: c.description });
          }
        });
      }
    } catch (e) {
      console.error("Extraction error:", e);
    }
  };

  const handleExpand = async () => {
    setIsGenerating(true);
    try {
      const charDescriptions = story.characters?.map(c => `${c.name}: ${c.description}`).join('; ') || '';
      const settingsDescriptions = story.settings?.map(s => `${s.name}(${s.category}): ${s.description}`).join('; ') || '';
      const worldDescriptions = story.worldSettings?.map(w => `${w.key}: ${w.value}`).join('; ') || '';
      
      // If we are in content mode but the user has a summary/beat sheet, feed it to AI!
      const finalBackground = story.background + (summary ? `\n本章大纲/节拍：${summary}` : '');
      
      const newText = await geminiService.expandParagraph(command || (editorMode === 'content' ? '继续发展剧情' : '扩展这段大纲'), {
        background: finalBackground || story.outline,
        characters: charDescriptions,
        settings: settingsDescriptions,
        worldSettings: worldDescriptions,
        previousText: editorMode === 'content' ? content.slice(-1500) : summary.slice(-1500)
      });
      
      if (editorMode === 'content') {
        const updatedContent = content + (content.endsWith('\n\n') ? '' : (content.endsWith('\n') ? '\n' : '\n\n')) + newText;
        setContent(updatedContent);
        updateChapter(currentChapter.id, { content: updatedContent, summary });
        setTimeout(() => { if(textareaRef.current) textareaRef.current.scrollTop = textareaRef.current.scrollHeight; }, 50);
      } else {
        const updatedSummary = summary + (summary.endsWith('\n\n') ? '' : (summary.endsWith('\n') ? '\n' : '\n\n')) + newText;
        setSummary(updatedSummary);
        updateChapter(currentChapter.id, { content, summary: updatedSummary });
        setTimeout(() => { if(summaryRef.current) summaryRef.current.scrollTop = summaryRef.current.scrollHeight; }, 50);
      }
      
      setCommand('');
    } catch(e) {
      alert(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReviseSelection = async (instruction: string) => {
    const textarea = editorMode === 'content' ? textareaRef.current : summaryRef.current;
    if (!textarea) return;
    
    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    
    const textToWorkWith = editorMode === 'content' ? content : summary;
    
    // If no selection, we can try to revise the last paragraph
    if (start === end) {
       const paragraphs = textToWorkWith.split('\n\n');
       if(paragraphs.length > 0) {
          const lastIndex = textToWorkWith.lastIndexOf(paragraphs[paragraphs.length-1]);
          start = lastIndex;
          end = textToWorkWith.length;
       }
    }
    
    if (start === end) {
       alert("请先选中一段文字然后再进行润色修改。");
       return;
    }
    
    const selectedText = textToWorkWith.substring(start, end);
    setIsGenerating(true);
    try {
      const revisedText = await geminiService.reviseText(selectedText, instruction);
      const newText = textToWorkWith.substring(0, start) + revisedText.trim() + textToWorkWith.substring(end);
      
      if (editorMode === 'content') {
        setContent(newText);
        updateChapter(currentChapter.id, { content: newText, summary });
      } else {
        setSummary(newText);
        updateChapter(currentChapter.id, { content, summary: newText });
      }
    } catch(e) {
      alert(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnalyze = async () => {
    if (!content.trim()) return;
    setIsGenerating(true);
    try {
      const result = await geminiService.analyzeChapter(content);
      // Update tension
      updateChapter(currentChapter.id, { tension: result.tension });
      
      // Add foreshadowings
      result.foreshadowings?.forEach((f: string) => {
        useStoryStore.getState().addForeshadowing({
          content: f,
          status: 'open',
          chapterId: currentChapter.id
        });
      });

      // Add triples to world settings
      result.triples?.forEach((t: string) => {
        const parts = t.split('||');
        if (parts.length >= 3) {
          useStoryStore.getState().addWorldSetting({
            key: parts[0].trim() + ' 关系',
            value: parts.join(' - ') + ` (提取自: ${currentChapter.title})`
          });
        }
      });
      alert('AI 深度感知完成！请查看大盘（档案室 - 文本感知 / 伏笔台账 / 世界观）。');
    } catch (e) {
      alert(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCheckConsistency = async () => {
    if (!content.trim() || story.characters.length === 0) return;
    setIsGenerating(true);
    setConsistencyResult(null);
    try {
      const result = await geminiService.checkCharacterConsistency(content, story.characters);
      setConsistencyResult(result);
    } catch (e) {
      alert(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBrainstorm = async () => {
    setIsGenerating(true);
    setBrainstormResult(null);
    try {
      const charDescriptions = story.characters?.map(c => `${c.name}: ${c.description}`).join('; ') || '';
      const settingsDescriptions = story.settings?.map(s => `${s.name}(${s.category}): ${s.description}`).join('; ') || '';
      
      const ideas = await geminiService.brainstormPlot({
        background: story.outline,
        characters: charDescriptions,
        settings: settingsDescriptions,
        previousText: content.slice(-2000)
      });
      setBrainstormResult(ideas);
    } catch (e) {
      alert(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToScraps = () => {
    const textarea = editorMode === 'content' ? textareaRef.current : summaryRef.current;
    if (!textarea) return;
    
    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    
    if (start === end) {
       alert("请先选中需要保存为废稿/碎片的文字。");
       return;
    }
    
    const textToWorkWith = editorMode === 'content' ? content : summary;
    const selectedText = textToWorkWith.substring(start, end);
    addScrap(selectedText);
    setActiveTab('scraps');
    
    // Optionally delete the selected text:
    if (window.confirm("已保存至碎片库。是否要从正文中删除该片段？")) {
       const newText = textToWorkWith.substring(0, start) + textToWorkWith.substring(end);
       if (editorMode === 'content') {
         setContent(newText);
         updateChapter(currentChapter.id, { content: newText, summary });
       } else {
         setSummary(newText);
         updateChapter(currentChapter.id, { content, summary: newText });
       }
    }
  };

  const handleSaveSnapshot = () => {
    const label = window.prompt("为当前快照命名（例如：大改前备份）", "手动备份");
    if (!label) return;
    saveSnapshot(currentChapter.id, label);
    setActiveTab('history');
  };

  return (
    <div className={`flex h-full w-full gap-4 ${focusMode ? 'fixed inset-0 z-50 bg-[var(--color-glass-bg)] app-background p-8' : ''}`}>
      {/* Editor Pane */}
      <div className={`flex-1 flex flex-col p-8 glass-panel relative z-10 ${focusMode ? 'max-w-4xl mx-auto shadow-2xl' : ''}`}>
               <div className={`flex justify-between items-start mb-6 transition-opacity duration-300 ${focusMode ? 'opacity-0 hover:opacity-100' : ''}`}>
           <div className="flex-1 mr-4">
             <div className="flex items-center gap-3 mb-2">
               <div className="text-xs text-[var(--color-glass-accent)] font-bold uppercase tracking-wider">
                 AI GENERATED • {editorMode === 'content' ? 'CURRENT DRAFT' : 'BEAT SHEET'}
               </div>
               <div className="flex bg-[rgba(255,255,255,0.05)] rounded-full p-0.5">
                 <button 
                   onClick={() => setEditorMode('content')}
                   className={`px-3 py-1 text-[10px] rounded-full uppercase tracking-wider font-bold transition-colors ${editorMode === 'content' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-white/40 hover:text-white/80'}`}
                 >
                   正文
                 </button>
                 <button 
                   onClick={() => setEditorMode('summary')}
                   className={`px-3 py-1 text-[10px] rounded-full uppercase tracking-wider font-bold transition-colors ${editorMode === 'summary' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-white/40 hover:text-white/80'}`}
                 >
                   节拍板
                 </button>
               </div>
             </div>
             
             <input 
               className="text-2xl font-light bg-transparent border-none outline-none text-[var(--color-glass-text)] w-full"
               value={currentChapter?.title || ''}
               onChange={(e) => updateChapter(currentChapter.id, { title: e.target.value })}
             />
           </div>
           <div className="flex items-center gap-2 text-xs font-mono opacity-60">
             <span>{(editorMode === 'content' ? content : summary).replace(/\s+/g, '').length} 字</span>
             <div className="h-4 w-px bg-white/20 mx-2"></div>
             
             {focusMode && (
               <>
                 <div className="group relative">
                   <button className="p-2 hover:opacity-100 rounded-full transition-opacity bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]" title="氛围皮肤">
                     <Palette size={14} />
                   </button>
                   <div className="absolute right-0 top-full mt-2 hidden group-hover:flex flex-col bg-[#1a1a1a] border border-[rgba(255,255,255,0.1)] rounded-lg shadow-xl overflow-hidden z-50 w-32">
                     <button onClick={() => setTheme('default')} className={`px-4 py-2 text-left hover:bg-white/10 ${theme === 'default' ? 'text-white' : 'text-gray-400'}`}>现代暗黑</button>
                     <button onClick={() => setTheme('cyberpunk')} className={`px-4 py-2 text-left hover:bg-white/10 ${theme === 'cyberpunk' ? 'text-cyan-400' : 'text-gray-400'}`}>赛博朋克</button>
                     <button onClick={() => setTheme('xianxia')} className={`px-4 py-2 text-left hover:bg-white/10 ${theme === 'xianxia' ? 'text-emerald-400' : 'text-gray-400'}`}>古风仙侠</button>
                   </div>
                 </div>

                 <div className="group relative">
                   <button className={`p-2 hover:opacity-100 rounded-full transition-opacity border ${activeNoise !== 'none' ? 'bg-[#10b981]/20 border-[#10b981]/50 text-[#10b981]' : 'bg-[rgba(255,255,255,0.05)] border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]'}`} title="白噪声">
                     <Headphones size={14} />
                   </button>
                   <div className="absolute right-0 top-full mt-2 hidden group-hover:flex flex-col bg-[#1a1a1a] border border-[rgba(255,255,255,0.1)] rounded-lg shadow-xl overflow-hidden z-50 w-32">
                     <button onClick={() => toggleNoise('none')} className={`px-4 py-2 text-left hover:bg-white/10 ${activeNoise === 'none' ? 'text-white' : 'text-gray-400'}`}>关闭</button>
                     <button onClick={() => toggleNoise('rain')} className={`px-4 py-2 text-left hover:bg-white/10 ${activeNoise === 'rain' ? 'text-[var(--color-glass-accent)]' : 'text-gray-400'}`}>落雨</button>
                     <button onClick={() => toggleNoise('cafe')} className={`px-4 py-2 text-left hover:bg-white/10 ${activeNoise === 'cafe' ? 'text-[var(--color-glass-accent)]' : 'text-gray-400'}`}>咖啡馆</button>
                     <button onClick={() => toggleNoise('keyboard')} className={`px-4 py-2 text-left hover:bg-white/10 ${activeNoise === 'keyboard' ? 'text-[var(--color-glass-accent)]' : 'text-gray-400'}`}>机械键盘</button>
                   </div>
                 </div>
                 <div className="h-4 w-px bg-white/20 mx-2"></div>
               </>
             )}

             <button onClick={() => setShowStats(true)} className="p-2 hover:opacity-100 rounded-full transition-opacity bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]" title="写作统计">
               <BarChart2 size={14} />
             </button>
             <button onClick={handleSaveSnapshot} className="p-2 hover:opacity-100 rounded-full transition-opacity bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]" title="保存快照">
               <Camera size={14} />
             </button>
             <button onClick={handleSave} className="p-2 hover:opacity-100 rounded-full transition-opacity bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]" title="保存">
               <Save size={14} />
             </button>
             <button onClick={() => setFocusMode(!focusMode)} className="p-2 hover:opacity-100 rounded-full transition-opacity bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)]" title="无干扰模式 / Zen Mode">
               {focusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
             </button>
           </div>
        </div>
        
        {editorMode === 'content' ? (
          <textarea 
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={handleSave}
            placeholder="故事从这里开始..."
            className={`flex-1 w-full resize-none outline-none text-[17px] leading-[1.8] text-[rgba(255,255,255,0.85)] tracking-wide scroll-smooth bg-transparent ${focusMode ? 'zen-editor' : ''}`}
          />
        ) : (
          <div className="flex-1 flex flex-col gap-4">
            <p className="text-sm opacity-60">使用节拍板（Beat Sheet）规划本章节的关键事件与剧情走向。AI 进行生成时会优先参考此处的节拍设计。</p>
            <textarea 
              ref={summaryRef}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              onBlur={handleSave}
              placeholder="- 场景1：...\n- 钩子：...\n- 高潮：..."
              className="flex-1 w-full resize-none outline-none text-[16px] leading-[1.8] text-[var(--color-glass-accent)] tracking-wide scroll-smooth bg-[rgba(16,185,129,0.02)] border border-[rgba(16,185,129,0.1)] p-4 rounded-xl"
            />
          </div>
        )}
      </div>

      {/* Control Pane - Hidden in focus mode */}
      {!focusMode && (
        <div className="w-[320px] glass-panel flex flex-col pt-6 overflow-hidden">
           
           <div className="px-6 flex-shrink-0">
              <div className="tag mb-4 inline-block">剧情导向</div>
              <textarea
                value={command}
                onChange={e => setCommand(e.target.value)}
                placeholder="Tell AI what happens next..."
                className="director-input h-24 mb-3 resize-none text-sm w-full"
              />
              
              <button 
                onClick={handleExpand}
                disabled={isGenerating}
                className="w-full py-3 bg-[rgba(16,185,129,0.15)] text-[var(--color-glass-accent)] border border-[rgba(16,185,129,0.4)] rounded-xl text-sm tracking-wide font-medium disabled:opacity-50 flex items-center justify-center gap-2 transition-all hover:bg-[rgba(16,185,129,0.25)]"
              >
                {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                扩写剧情
              </button>
           </div>

           <div className="px-6 mt-6 flex-shrink-0">
              <div className="tag mb-4 inline-block">选中文本干预 (智能润色)</div>
              
              <div className="grid grid-cols-2 gap-2">
                 {[
                   { label: '扩展细节描写', cmd: '增加由于人物情绪变化导致的物理动作、场景反馈，让描写更加立体饱满。' },
                   { label: '加快剧情节奏', cmd: '删除冗长的铺垫，让人物动作和对话更加紧凑，加速剧情演进速度。' },
                   { label: '改变行文语气', cmd: '切换语气，将这段话重写为一个冷峻克制、或者戏谑幽默的版本，以供参考。' },
                   { label: '增强画面感', cmd: '使用更有比喻感、更有张力的动词和名词来呈现视觉冲击，构建强烈的画面感。' },
                 ].map((btn, i) => (
                   <button 
                    key={i}
                    disabled={isGenerating}
                    onClick={() => handleReviseSelection(btn.cmd)}
                    className="px-3 py-2 text-xs font-medium rounded-lg text-[var(--color-glass-text)] bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.1)] transition-all disabled:opacity-50"
                   >
                     {btn.label}
                   </button>
                 ))}
              </div>
           </div>
           
           <div className="px-6 mt-6 flex-shrink-0">
              <div className="tag mb-4 inline-block">认知与提取（辅助与校对）</div>
              <div className="flex flex-col gap-2">
                <button 
                  onClick={handleAnalyze}
                  disabled={isGenerating || !content.trim()}
                  className="w-full py-2 bg-[rgba(147,51,234,0.15)] text-[#c084fc] border border-[rgba(147,51,234,0.4)] rounded-xl text-sm tracking-wide font-medium disabled:opacity-50 flex items-center justify-center gap-2 transition-all hover:bg-[rgba(147,51,234,0.25)]"
                >
                  {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Globe size={16} />}
                  分析: 提取三元组/伏笔/张力
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={handleCheckConsistency}
                    disabled={isGenerating || !content.trim() || story.characters.length === 0}
                    className="w-full py-2 bg-[rgba(234,179,8,0.15)] text-[#facc15] border border-[rgba(234,179,8,0.4)] rounded-xl text-xs tracking-wide font-medium disabled:opacity-50 flex items-center justify-center gap-1 transition-all hover:bg-[rgba(234,179,8,0.25)]"
                  >
                    角色一致性检查
                  </button>
                  <button 
                    onClick={handleBrainstorm}
                    disabled={isGenerating}
                    className="w-full py-2 bg-[rgba(56,189,248,0.15)] text-[#38bdf8] border border-[rgba(56,189,248,0.4)] rounded-xl text-xs tracking-wide font-medium disabled:opacity-50 flex items-center justify-center gap-1 transition-all hover:bg-[rgba(56,189,248,0.25)]"
                  >
                    <Sparkles size={14} />
                    灵感推演脑暴
                  </button>
                </div>
                <button 
                  onClick={handleSaveToScraps}
                  disabled={isGenerating}
                  className="w-full mt-1 py-2 bg-[rgba(255,255,255,0.05)] text-[rgba(255,255,255,0.7)] border border-[rgba(255,255,255,0.1)] rounded-xl text-xs tracking-wide font-medium disabled:opacity-50 flex items-center justify-center gap-1 transition-all hover:bg-[rgba(255,255,255,0.1)] hover:text-white"
                >
                  <Scissors size={14} />
                  将选中文字丢入灵感碎片库
                </button>
              </div>
           </div>
           
           {/* Context Snapshot */}
           <div className="mt-8 flex-1 flex flex-col min-h-0 border-t border-[rgba(255,255,255,0.05)]">
             <div className="flex px-4 pt-4 gap-2 mb-2">
                <button
                  onClick={() => setActiveTab('characters')}
                  className={`p-2 rounded-md ${activeTab === 'characters' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-gray-400 hover:text-white'} transition-colors`}
                  title="登场人物"
                >
                  <User size={16} />
                </button>
                <button
                  onClick={() => setActiveTab('settings')}
                  className={`p-2 rounded-md ${activeTab === 'settings' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-gray-400 hover:text-white'} transition-colors`}
                  title="地点物品"
                >
                  <MapPin size={16} />
                </button>
                <button
                  onClick={() => setActiveTab('world')}
                  className={`p-2 rounded-md ${activeTab === 'world' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-gray-400 hover:text-white'} transition-colors`}
                  title="世界观"
                >
                  <Globe size={16} />
                </button>
                <button
                  onClick={() => setActiveTab('foreshadowing')}
                  className={`p-2 rounded-md ${activeTab === 'foreshadowing' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-gray-400 hover:text-white'} transition-colors`}
                  title="悬念与伏笔"
                >
                  <Target size={16} />
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`p-2 rounded-md ${activeTab === 'history' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-gray-400 hover:text-white'} transition-colors`}
                  title="版本快照"
                >
                  <History size={16} />
                </button>
                <button
                  onClick={() => setActiveTab('scraps')}
                  className={`p-2 rounded-md ${activeTab === 'scraps' ? 'bg-[rgba(255,255,255,0.1)] text-white' : 'text-gray-400 hover:text-white'} transition-colors`}
                  title="灵感碎片库"
                >
                  <Scissors size={16} />
                </button>
             </div>
             
             <div className="flex-1 overflow-y-auto px-6 pb-6">
               <div className="flex flex-col gap-3">
                 {activeTab === 'characters' && (
                   story.characters.length === 0 ? (
                     <div className="text-xs opacity-50 p-4 text-center border border-[rgba(255,255,255,0.05)] rounded-lg">保存内容后AI会自动提取。</div>
                   ) : (
                     story.characters.map((c, idx) => (
                       <div key={c.id} className={`character-card p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] border-l-2 ${idx % 2 === 1 ? 'border-l-rose-400' : 'border-l-[var(--color-glass-accent)]'}`}>
                         <div className="font-bold text-sm text-[var(--color-glass-text)]">{c.name}</div>
                         <div className="text-xs opacity-60 mt-1 line-clamp-3" title={c.description}>{c.description}</div>
                       </div>
                     ))
                   )
                 )}
                 {activeTab === 'settings' && (
                   (!story.settings || story.settings.length === 0) ? (
                     <div className="text-xs opacity-50 p-4 text-center border border-[rgba(255,255,255,0.05)] rounded-lg">暂无设定档案</div>
                   ) : (
                     story.settings.map((s, idx) => (
                       <div key={s.id} className="p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                         <div className="font-bold text-sm text-[var(--color-glass-text)]">{s.name}</div>
                         <div className="text-[10px] text-[var(--color-glass-accent)] uppercase mt-0.5">{s.category}</div>
                         <div className="text-xs opacity-60 mt-1 line-clamp-3" title={s.description}>{s.description}</div>
                       </div>
                     ))
                   )
                 )}
                 {activeTab === 'world' && (
                   (!story.worldSettings || story.worldSettings.length === 0) ? (
                     <div className="text-xs opacity-50 p-4 text-center border border-[rgba(255,255,255,0.05)] rounded-lg">暂无世界观设定</div>
                   ) : (
                     story.worldSettings.map((w, idx) => (
                       <div key={w.id} className="p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                         <div className="font-bold text-sm text-[var(--color-glass-text)]">{w.key}</div>
                         <div className="text-xs opacity-60 mt-1 line-clamp-3" title={w.value}>{w.value}</div>
                       </div>
                     ))
                   )
                 )}
                 {activeTab === 'foreshadowing' && (
                   (!story.foreshadowings || story.foreshadowings.filter(f => f.status === 'open').length === 0) ? (
                     <div className="text-xs opacity-50 p-4 text-center border border-[rgba(255,255,255,0.05)] rounded-lg">暂无待回收的悬念或伏笔</div>
                   ) : (
                     story.foreshadowings.filter(f => f.status === 'open').map((f, idx) => (
                       <div key={f.id} className="p-3 rounded-lg bg-[rgba(244,63,94,0.05)] border border-[rgba(244,63,94,0.1)] text-rose-100">
                         <div className="font-bold text-xs text-rose-300 flex items-center gap-1.5 mb-1"><Target size={12}/> 待回收</div>
                         <div className="text-sm opacity-80 mt-1 line-clamp-3" title={f.content}>{f.content}</div>
                       </div>
                     ))
                   )
                 )}
                 {activeTab === 'scraps' && (
                   (!story.scraps || story.scraps.length === 0) ? (
                     <div className="text-xs opacity-50 p-4 text-center border border-[rgba(255,255,255,0.05)] rounded-lg">碎片库空空如也，选中文字来丢入碎片库。</div>
                   ) : (
                     story.scraps.map((sc, idx) => (
                       <div key={sc.id} className="p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] group relative">
                         <div className="text-sm opacity-80 mt-1 whitespace-pre-wrap">{sc.content}</div>
                         <div className="text-[10px] opacity-40 mt-3 font-mono">{new Date(sc.createdAt).toLocaleString()}</div>
                         <button 
                           onClick={() => deleteScrap(sc.id)}
                           className="absolute top-2 right-2 p-1.5 rounded-md bg-[rgba(239,68,68,0.1)] text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[rgba(239,68,68,0.2)]"
                         >
                           <Trash2 size={14} />
                         </button>
                       </div>
                     ))
                   )
                 )}
                 {activeTab === 'history' && (
                   (!currentChapter.snapshots || currentChapter.snapshots.length === 0) ? (
                     <div className="text-xs opacity-50 p-4 text-center border border-[rgba(255,255,255,0.05)] rounded-lg">当前章节暂无快照，可点击左侧相机按钮保存。</div>
                   ) : (
                     currentChapter.snapshots.map((sn, idx) => (
                       <div key={sn.id} className="p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                         <div className="font-bold text-sm text-[var(--color-glass-accent)] mb-1">{sn.label}</div>
                         <div className="text-[10px] opacity-40 font-mono mb-2">{new Date(sn.createdAt).toLocaleString()}</div>
                         <div className="text-xs opacity-60 line-clamp-2">{sn.content}</div>
                         <button 
                           onClick={() => {
                             if(window.confirm('确定要恢复到此快照吗？当前内容将被覆盖。')) {
                               setContent(sn.content);
                               setSummary(sn.summary);
                               updateChapter(currentChapter.id, { content: sn.content, summary: sn.summary });
                             }
                           }}
                           className="mt-3 w-full py-1.5 rounded bg-[rgba(255,255,255,0.05)] text-xs hover:bg-[rgba(255,255,255,0.1)] transition-colors text-white"
                         >
                           恢复此快照
                         </button>
                       </div>
                     ))
                   )
                 )}
               </div>
             </div>
           </div>
        </div>
      )}
      {showStats && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl w-[90%] max-w-md overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-[rgba(255,255,255,0.05)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <BarChart2 size={18} className="text-[var(--color-glass-accent)]" />
                <h3 className="text-lg font-bold">数据概览 (Writing Stats)</h3>
              </div>
              <button 
                onClick={() => setShowStats(false)}
                className="text-[rgba(255,255,255,0.4)] hover:text-white transition-colors p-1"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 flex flex-col gap-6">
               <div className="grid grid-cols-2 gap-4">
                 <div className="p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                    <div className="text-xs text-[rgba(255,255,255,0.4)] mb-1 uppercase tracking-wider font-bold">当前章节字数</div>
                    <div className="text-2xl font-light text-white">{content.replace(/\s+/g, '').length}</div>
                 </div>
                 <div className="p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                    <div className="text-xs text-[rgba(255,255,255,0.4)] mb-1 uppercase tracking-wider font-bold">全书总字数</div>
                    <div className="text-2xl font-light text-[var(--color-glass-accent)]">
                      {story.chapters.reduce((acc, chap) => acc + (chap.content || '').replace(/\s+/g, '').length, 0)}
                    </div>
                 </div>
                 <div className="p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                    <div className="text-xs text-[rgba(255,255,255,0.4)] mb-1 uppercase tracking-wider font-bold">章节总数</div>
                    <div className="text-2xl font-light text-white">{story.chapters.length}</div>
                 </div>
                 <div className="p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                    <div className="text-xs text-[rgba(255,255,255,0.4)] mb-1 uppercase tracking-wider font-bold">收录角色</div>
                    <div className="text-2xl font-light text-white">{story.characters.length}</div>
                 </div>
               </div>

               <div className="p-4 rounded-xl bg-[rgba(16,185,129,0.03)] border border-[rgba(16,185,129,0.1)] flex items-center justify-between">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-[rgba(16,185,129,0.1)] flex items-center justify-center text-[var(--color-glass-accent)]">
                     <Target size={20} />
                   </div>
                   <div>
                     <div className="text-sm font-bold text-white mb-0.5">每日字数目标</div>
                     <div className="text-xs text-[rgba(255,255,255,0.5)]">完成度：{Math.min(100, Math.round(((content.replace(/\s+/g, '').length) / dailyGoal) * 100))}%</div>
                   </div>
                 </div>
                 <div className="text-right flex items-end gap-1">
                    <input 
                      type="number" 
                      value={dailyGoal}
                      onChange={(e) => handleDailyGoalChange(e.target.value)}
                      className="w-16 bg-transparent text-right text-lg font-bold text-white border-b border-[rgba(16,185,129,0.3)] focus:border-[var(--color-glass-accent)] outline-none"
                    />
                    <span className="text-[10px] text-[rgba(255,255,255,0.4)] font-normal pb-1">字/天</span>
                 </div>
               </div>
            </div>
            
            <div className="px-6 py-4 border-t border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.02)]">
               <button 
                 onClick={() => setShowStats(false)}
                 className="w-full py-2.5 rounded-lg bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.15)] transition-colors text-sm font-medium text-white"
               >
                 关闭
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Brainstorm Modal */}
      {brainstormResult && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl w-[90%] max-w-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-[rgba(255,255,255,0.05)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <Sparkles size={18} className="text-[#38bdf8]" />
                <h3 className="text-lg font-bold">灵感脑暴 (Brainstorming)</h3>
              </div>
              <button onClick={() => setBrainstormResult(null)} className="text-[rgba(255,255,255,0.4)] hover:text-white transition-colors p-1"><X size={18} /></button>
            </div>
            <div className="p-6 flex flex-col gap-4 overflow-y-auto max-h-[60vh]">
               {brainstormResult.length === 0 ? (
                 <div className="text-center opacity-50 py-4 text-sm">未能生成灵感，请重试。</div>
               ) : (
                 brainstormResult.map((idea, idx) => (
                   <div key={idx} className="p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] text-[15px] leading-relaxed text-[rgba(255,255,255,0.85)]">
                     <span className="font-bold text-[#38bdf8] mr-2 block mb-1">推荐走向 {idx + 1}</span>
                     {idea}
                   </div>
                 ))
               )}
            </div>
            <div className="px-6 py-4 border-t border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.02)] flex justify-end">
               <button onClick={() => setBrainstormResult(null)} className="px-6 py-2.5 rounded-lg bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.15)] transition-colors text-sm font-medium text-white">关闭</button>
            </div>
          </div>
        </div>
      )}

      {/* Consistency Modal */}
      {consistencyResult && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-2xl w-[90%] max-w-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b border-[rgba(255,255,255,0.05)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <User size={18} className="text-[#facc15]" />
                <h3 className="text-lg font-bold">角色一致性检查 (Consistency Check)</h3>
              </div>
              <button onClick={() => setConsistencyResult(null)} className="text-[rgba(255,255,255,0.4)] hover:text-white transition-colors p-1"><X size={18} /></button>
            </div>
            <div className="p-6 flex flex-col gap-4 overflow-y-auto max-h-[60vh]">
               {consistencyResult.inconsistencies.length === 0 ? (
                 <div className="p-4 rounded-xl bg-[rgba(16,185,129,0.05)] border border-[rgba(16,185,129,0.1)] text-[#10b981] flex items-center gap-3">
                   完美！当前章节中未检测到明显的角色 OOC (Out Of Character) 问题。
                 </div>
               ) : (
                 <div className="flex flex-col gap-3">
                   <div className="text-sm font-bold text-rose-400 mb-1">⚠️ 发现潜在的设定冲突：</div>
                   {consistencyResult.inconsistencies.map((inc, idx) => (
                     <div key={idx} className="p-3 rounded-lg bg-[rgba(244,63,94,0.05)] border border-[rgba(244,63,94,0.1)] text-rose-200 text-sm leading-relaxed">
                       {inc}
                     </div>
                   ))}
                 </div>
               )}
               {consistencyResult.comment && (
                 <div className="mt-4 p-4 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] text-[14px] leading-relaxed text-[rgba(255,255,255,0.7)]">
                   <div className="font-bold text-[rgba(255,255,255,0.9)] mb-1 text-xs uppercase opacity-50">AI 点评</div>
                   {consistencyResult.comment}
                 </div>
               )}
            </div>
            <div className="px-6 py-4 border-t border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.02)] flex justify-end">
               <button onClick={() => setConsistencyResult(null)} className="px-6 py-2.5 rounded-lg bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.15)] transition-colors text-sm font-medium text-white">关闭</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
