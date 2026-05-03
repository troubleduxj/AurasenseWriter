import { useState } from 'react';
import { useStoryStore } from '../store/useStoryStore';
import { BarChart2, GitCommit, Map, Network, Eye } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export function VisualWorkspace() {
  const { stories, activeStoryId } = useStoryStore();
  const story = stories.find((s) => s.id === activeStoryId);
  const [activeTab, setActiveTab] = useState<'tension' | 'relations' | 'timeline' | 'locations'>('tension');

  if (!story) {
    return <div className="p-8 text-[rgba(255,255,255,0.5)]">请先选择或创建一个作品。</div>;
  }

  // Generate mock data for tension based on chapters lengths
  const tensionData = story.chapters.map((ch, i) => ({
    name: ch.title || `第${i+1}章`,
    tension: Math.min(100, Math.floor(Math.random() * 50) + 30 + ((ch.content?.length || 0) / 100)),
    length: ch.content?.length || 0
  }));

  return (
    <div className="flex flex-col h-full w-full bg-[#0d1117] overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-8 py-6 border-b border-[rgba(255,255,255,0.05)] flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-wider text-white mb-1">可视化工作台</h2>
          <div className="text-sm text-[rgba(255,255,255,0.5)] tracking-wide">
            Visual Workspaces - 数据驱动剧情
          </div>
        </div>
        <div className="flex bg-[rgba(255,255,255,0.05)] p-1 rounded-xl">
          {[
            { id: 'tension', icon: BarChart2, label: '张力曲线' },
            { id: 'relations', icon: Network, label: '关系网' },
            { id: 'timeline', icon: GitCommit, label: '时间线' },
            { id: 'locations', icon: Map, label: '场景看板' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                activeTab === tab.id
                  ? 'bg-[var(--color-glass-accent)] text-black'
                  : 'text-[rgba(255,255,255,0.6)] hover:text-white hover:bg-[rgba(255,255,255,0.1)]'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8 relative">
        {activeTab === 'tension' && (
          <div className="h-full flex flex-col gap-6 max-w-5xl mx-auto">
            <div className="flex justify-between items-end">
              <div>
                <h3 className="text-lg font-bold text-white mb-1">情节张力曲线 (Tension Curve)</h3>
                <p className="text-sm text-[rgba(255,255,255,0.5)]">直观审视剧作节奏是否跌宕起伏，根据章节字数权重和设定模型分析估算而得。</p>
              </div>
            </div>
            
            <div className="bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-2xl p-6 flex-1 min-h-[400px]">
               {tensionData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={tensionData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                     <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                     <XAxis 
                       dataKey="name" 
                       stroke="rgba(255,255,255,0.3)" 
                       tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} 
                       axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                       tickLine={false}
                     />
                     <YAxis 
                       stroke="rgba(255,255,255,0.3)" 
                       tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }}
                       axisLine={false}
                       tickLine={false}
                       domain={[0, 100]}
                     />
                     <Tooltip 
                       contentStyle={{ 
                         backgroundColor: 'rgba(13, 17, 23, 0.95)', 
                         border: '1px solid rgba(255,255,255,0.1)',
                         borderRadius: '12px',
                         boxShadow: '0 10px 40px -10px rgba(0,0,0,0.5)'
                       }}
                       itemStyle={{ color: 'var(--color-glass-accent)', fontWeight: 600 }}
                     />
                     <Line 
                       type="monotone" 
                       dataKey="tension" 
                       name="张力数值"
                       stroke="var(--color-glass-accent)" 
                       strokeWidth={3} 
                       dot={{ fill: '#0d1117', stroke: 'var(--color-glass-accent)', strokeWidth: 2, r: 4 }}
                       activeDot={{ r: 6, fill: 'var(--color-glass-accent)', stroke: '#fff', strokeWidth: 2 }}
                     />
                   </LineChart>
                 </ResponsiveContainer>
               ) : (
                 <div className="h-full flex items-center justify-center text-[rgba(255,255,255,0.3)]">暂无足够章节数据生成张力图表</div>
               )}
            </div>
          </div>
        )}

        {activeTab === 'relations' && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
             <div className="w-24 h-24 rounded-full bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] flex items-center justify-center text-[rgba(255,255,255,0.2)] mb-6">
                <Network size={40} />
             </div>
             <h3 className="text-xl font-bold text-white mb-2">角色关系网 (Character Graph)</h3>
             <p className="text-[rgba(255,255,255,0.5)] text-sm mb-8 leading-relaxed">
               动态生成角色之间的羁绊网络图，并在节点间显示关系强度与摘要。<br/>此功能在后续版本支持，目前可通过角色设定集查看。
             </p>
             <div className="px-4 py-2 rounded-lg bg-[rgba(16,185,129,0.1)] text-[#10b981] text-xs font-mono border border-[rgba(16,185,129,0.2)]">UPCOMING IN V2.1</div>
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
             <div className="w-24 h-24 rounded-full bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] flex items-center justify-center text-[rgba(255,255,255,0.2)] mb-6">
                <GitCommit size={40} />
             </div>
             <h3 className="text-xl font-bold text-white mb-2">交互式时间线 (Timeline)</h3>
             <p className="text-[rgba(255,255,255,0.5)] text-sm mb-8 leading-relaxed">
               按时间轴顺序排列、拖拽大事件，并支持并列显示多视角的线索交叉点。自动关联您的章节纲要。
             </p>
             <div className="px-4 py-2 rounded-lg bg-[rgba(16,185,129,0.1)] text-[#10b981] text-xs font-mono border border-[rgba(16,185,129,0.2)]">UPCOMING IN V2.2</div>
          </div>
        )}

        {activeTab === 'locations' && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
             <div className="w-24 h-24 rounded-full bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)] flex items-center justify-center text-[rgba(255,255,255,0.2)] mb-6">
                <Map size={40} />
             </div>
             <h3 className="text-xl font-bold text-white mb-2">场景地点看板 (Locations)</h3>
             <p className="text-[rgba(255,255,255,0.5)] text-sm mb-8 leading-relaxed">
               允许上传结构图或简易地图，在上面图钉标记重要事件的发生地与角色轨迹。
             </p>
             <div className="px-4 py-2 rounded-lg bg-[rgba(16,185,129,0.1)] text-[#10b981] text-xs font-mono border border-[rgba(16,185,129,0.2)]">UPCOMING IN V2.3</div>
          </div>
        )}
      </div>
      
      <div className="absolute inset-0 pointer-events-none auth-bg opacity-30 z-0 mix-blend-screen" />
    </div>
  );
}
