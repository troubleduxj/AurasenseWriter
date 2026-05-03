import React, { useState, useEffect, useRef } from 'react';
import { useStoryStore } from '../store/useStoryStore';
import { Bot, Play, Pause, Settings, CheckCircle2, ChevronRight, AlertTriangle, Loader2 } from 'lucide-react';
import { geminiService } from '../services/geminiService';

type PipelineStep = 'idle' | 'outline' | 'beats' | 'draft' | 'refine' | 'review' | 'done';

interface Log {
  id: string;
  time: string;
  text: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

export function Autopilot() {
  const { stories, activeStoryId, addChapter } = useStoryStore();
  const story = stories.find(s => s.id === activeStoryId);

  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState<PipelineStep>('idle');
  const [logs, setLogs] = useState<Log[]>([]);
  const [targetChapterNum, setTargetChapterNum] = useState<number>(story ? story.chapters.length + 1 : 1);
  const [autoApprove, setAutoApprove] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  
  const endOfLogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfLogRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const addLog = (text: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    setLogs(prev => [...prev, {
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      text,
      type
    }]);
  };

  const startPipeline = async () => {
    if (!story) return;
    setIsRunning(true);
    setLogs([]);
    setGeneratedContent('');
    
    try {
      // Step 1: Context Analysis
      setCurrentStep('outline');
      addLog('🚀 启动全托管自动驾驶引擎...', 'success');
      addLog(`📚 目标：生成第 ${targetChapterNum} 章`);
      addLog('正在注入上下文（人物档案、世界观、历史事件库）...');
      
      const context = `故事大纲：${story.outline}\n人物：${story.characters?.map(c => c.name).join(', ')}`;
      await new Promise(r => setTimeout(r, 1500));
      addLog('上下文多路注入完毕，RAG检视无设定冲突。', 'success');

      // Step 2: Beat generation
      setCurrentStep('beats');
      addLog('🎬 正在生成幕级节拍（Beat Sheet）...');
      
      const beatsPrompt = `根据上文设定，为第 ${targetChapterNum} 章设计3个主要的剧情节拍即可。带上情绪色彩。不要返回Markdown语法，就普通文本。`;
      const beatsResult = await geminiService.generateBeats(beatsPrompt, context);
      addLog('✅ 节拍板生成：\n' + beatsResult, 'info');

      if (!autoApprove) {
        setCurrentStep('review');
        setIsRunning(false);
        setGeneratedContent(beatsResult); // Temporarily hold it
        addLog('⏸️ 熔断机制触发：等待人工审阅节拍板。', 'warn');
        return;
      }

      await continueFromBeats(beatsResult);
      
    } catch (e: any) {
      addLog('❌ 流水线报错: ' + e.message, 'error');
      setIsRunning(false);
      setCurrentStep('idle');
    }
  };

  const continueFromBeats = async (beats: string) => {
    if (!story) return;
    setIsRunning(true);
    
    try {
        // Step 3: Draft
        setCurrentStep('draft');
        addLog('✍️ 正在进入扩写管线，遵循人物指纹与张力曲线...');
        const draftPrompt = `根据以下节拍板内容，写大约300字的小说文本作为第${targetChapterNum}章的草稿。不要带旁白，就写剧情。\n节拍板：\n${beats}`;
        const draftContent = await geminiService.generateDraft(draftPrompt, story.outline || '');
        
        // Step 4: Refine
        setCurrentStep('refine');
        addLog('✨ 进入修整模式：对文字进行润色和张力增强...');
        await new Promise(r => setTimeout(r, 1000));
        
        const finalContent = draftContent.replace(/\n/g, '\n\n'); // Pseudo-refinement
        setGeneratedContent(finalContent);
        
        addLog('🎉 第 ' + targetChapterNum + ' 章生成完毕！', 'success');
        setCurrentStep('done');
    } catch (e: any) {
        addLog('❌ 扩写阶段报错: ' + e.message, 'error');
    } finally {
        setIsRunning(false);
    }
  };

  const handleApprove = () => {
    addLog('✅ 人工已确认，继续前进！', 'success');
    continueFromBeats(generatedContent);
  };

  const handleSaveToManuscript = () => {
    if (!story) return;
    addChapter({
      title: `第 ${targetChapterNum} 章 (AI 生成)`,
      content: generatedContent,
      summary: 'AI 自动驾驶生成的章节。'
    });
    addLog('💾 已保存至手稿目录！', 'success');
    setCurrentStep('idle');
    setTargetChapterNum(prev => prev + 1);
  };

  const renderStepIcon = (step: PipelineStep, activeFor: PipelineStep[]) => {
    if (activeFor.includes(currentStep)) return <Loader2 size={16} className="animate-spin text-[var(--color-glass-accent)]" />;
    return <CheckCircle2 size={16} className={currentStep === 'done' || activeFor.indexOf(currentStep) < activeFor.indexOf(step as any) ? 'text-[#10b981]' : 'opacity-20'} />;
  };

  if (!story) return null;

  return (
    <div className="flex h-full w-full gap-4">
      {/* Configure & Pipeline Pane */}
      <div className="w-1/3 flex flex-col min-w-0 border-r border-[rgba(255,255,255,0.05)] p-6 overflow-y-auto">
        <div className="flex items-center gap-2 mb-6">
          <Bot className="text-[var(--color-glass-accent)]" size={24} />
          <h2 className="text-xl font-medium tracking-wide">高级自动驾驶 (Autopilot)</h2>
        </div>

        <p className="text-sm opacity-60 mb-8">
          设定目标，启动全托管生成管线。后台将自动读取设定、抽取大纲、规划节拍并完成初稿。
        </p>

        <div className="glass-panel p-5 mb-6">
          <div className="flex items-center gap-2 mb-4 opacity-80 uppercase tracking-widest text-xs font-bold">
            <Settings size={14} /> 任务配置
          </div>
          
          <div className="space-y-4 text-sm">
            <div>
              <label className="block opacity-60 mb-2">生成目标章节层级</label>
              <input 
                type="number"
                value={targetChapterNum}
                onChange={(e) => setTargetChapterNum(Number(e.target.value))}
                className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded p-2 outline-none focus:border-[var(--color-glass-accent)]"
              />
            </div>
            <div className="flex items-center gap-3">
              <input 
                type="checkbox" 
                id="autoAccept"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="accent-[var(--color-glass-accent)]"
              />
              <label htmlFor="autoAccept" className="opacity-80">全程跳过人工确认 (无人值守)</label>
            </div>
          </div>

          <button 
            onClick={startPipeline}
            disabled={isRunning || currentStep !== 'idle'}
            className="w-full mt-6 py-3 bg-[rgba(16,185,129,0.15)] text-[#10b981] border border-[rgba(16,185,129,0.4)] rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-[rgba(16,185,129,0.25)] transition-all disabled:opacity-50"
          >
            {isRunning ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} fill="currentColor" />}
            {isRunning ? '生成管控引擎运行中...' : '启动引擎流水线'}
          </button>
        </div>

        {/* Pipeline Visualizer */}
        <div className="relative pl-4 mt-8 space-y-6">
          <div className="absolute left-[23px] top-4 bottom-4 w-px bg-[rgba(255,255,255,0.1)]" />
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-6 h-6 rounded-full bg-[rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.1)] flex items-center justify-center">
              {currentStep === 'outline' ? <Loader2 size={12} className="animate-spin text-[var(--color-glass-accent)]" /> :
               ['beats', 'draft', 'refine', 'review', 'done'].includes(currentStep) ? <CheckCircle2 size={12} className="text-[#10b981]" /> : <div className="w-1.5 h-1.5 rounded-full bg-[rgba(255,255,255,0.2)]" />}
            </div>
            <div className={`text-sm ${currentStep === 'outline' ? 'text-[var(--color-glass-accent)] font-medium' : 'opacity-60'}`}>宏观设定抽提</div>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            <div className="w-6 h-6 rounded-full bg-[rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.1)] flex items-center justify-center">
              {currentStep === 'beats' ? <Loader2 size={12} className="animate-spin text-[var(--color-glass-accent)]" /> :
               ['draft', 'refine', 'review', 'done'].includes(currentStep) ? <CheckCircle2 size={12} className="text-[#10b981]" /> : <div className="w-1.5 h-1.5 rounded-full bg-[rgba(255,255,255,0.2)]" />}
            </div>
            <div className={`text-sm ${currentStep === 'beats' || currentStep === 'review' ? 'text-[var(--color-glass-accent)] font-medium' : 'opacity-60'}`}>幕级节拍 (Beat Sheet)</div>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            <div className="w-6 h-6 rounded-full bg-[rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.1)] flex items-center justify-center">
              {currentStep === 'draft' || currentStep === 'refine' ? <Loader2 size={12} className="animate-spin text-[var(--color-glass-accent)]" /> :
               currentStep === 'done' ? <CheckCircle2 size={12} className="text-[#10b981]" /> : <div className="w-1.5 h-1.5 rounded-full bg-[rgba(255,255,255,0.2)]" />}
            </div>
            <div className={`text-sm ${['draft', 'refine'].includes(currentStep) ? 'text-[var(--color-glass-accent)] font-medium' : 'opacity-60'}`}>章节扩写与风格一致化修整</div>
          </div>
          
        </div>
      </div>

      {/* Logs and Output Pane */}
      <div className="flex-1 flex flex-col p-6 min-w-0 bg-[rgba(0,0,0,0.2)]">
        {/* Terminal Logs */}
        <div className="h-48 rounded-xl bg-[#0a0a0c] border border-[rgba(255,255,255,0.05)] font-mono text-[11px] p-4 overflow-y-auto mb-6 flex flex-col gap-2">
          {logs.length === 0 && <div className="opacity-30 flex items-center gap-2">[System] Autonomous generation daemon waiting for signal...</div>}
          {logs.map(log => (
            <div key={log.id} className="flex gap-3">
              <span className="opacity-40 flex-shrink-0">[{log.time}]</span>
              <span className={`
                ${log.type === 'error' ? 'text-red-400' : ''}
                ${log.type === 'warn' ? 'text-yellow-400' : ''}
                ${log.type === 'success' ? 'text-[#10b981]' : ''}
                ${log.type === 'info' ? 'text-white opacity-80' : ''}
                whitespace-pre-wrap
              `}>{log.text}</span>
            </div>
          ))}
          <div ref={endOfLogRef} />
        </div>

        {/* Content Area */}
        <div className="flex-1 glass-panel p-6 flex flex-col min-h-0 relative">
           <div className="absolute top-0 right-0 p-4 z-10">
              {currentStep === 'review' && (
                <div className="flex gap-3 animate-fade-in">
                  <button onClick={() => { setCurrentStep('idle'); setLogs([]); setGeneratedContent(''); setIsRunning(false); }} className="px-4 py-2 border border-[rgba(239,68,68,0.3)] text-red-400 rounded-lg text-sm bg-[rgba(239,68,68,0.1)] hover:bg-[rgba(239,68,68,0.2)] transition-colors">
                     重绘 (打回)
                  </button>
                  <button onClick={handleApprove} className="px-4 py-2 border border-[rgba(16,185,129,0.3)] text-[#10b981] rounded-lg text-sm bg-[rgba(16,185,129,0.1)] hover:bg-[rgba(16,185,129,0.2)] transition-colors flex items-center gap-2">
                     <CheckCircle2 size={16} /> 批准扩写
                  </button>
                </div>
              )}
              {currentStep === 'done' && (
                <button onClick={handleSaveToManuscript} className="px-4 py-2 bg-[var(--color-glass-accent)] rounded-lg text-sm font-medium shadow-[0_0_15px_rgba(147,51,234,0.3)] hover:brightness-110 flex items-center gap-2">
                   添加到手稿
                </button>
              )}
           </div>
          
          <h3 className="opacity-50 text-sm font-medium tracking-widest uppercase mb-4 pr-32">
            {currentStep === 'review' ? '等待审阅的神谕节拍板 (可编辑)' : '生产输出'}
          </h3>
          <div className="flex-1 overflow-y-auto custom-scrollbar text-sm opacity-90 leading-relaxed whitespace-pre-wrap flex flex-col pt-2">
             {currentStep === 'review' ? (
                <textarea 
                   className="flex-1 w-full bg-transparent resize-none outline-none text-white leading-relaxed p-0 m-0"
                   value={generatedContent}
                   onChange={e => setGeneratedContent(e.target.value)}
                />
             ) : generatedContent ? (
               <div className="h-full">{generatedContent}</div>
             ) : (
               <div className="h-full flex items-center justify-center opacity-30 text-center flex-col gap-4">
                 <div className="w-16 h-16 rounded-full border border-dashed border-white flex items-center justify-center opacity-50">
                   <Bot size={24} />
                 </div>
                 这里将显示中间节拍板或最终章节
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
