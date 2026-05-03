import React, { useState, useRef, useEffect } from 'react';
import { useStoryStore } from '../store/useStoryStore';
import { Plus, BookOpen, Clock, Trash2, X, Edit2, Check } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  onSelectStory: () => void;
}

export function Library({ onSelectStory }: Props) {
  const { stories, createStory, setActiveStoryId, deleteStory, updateStoryById } = useStoryStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [storyToDelete, setStoryToDelete] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = () => {
    if (!newTitle.trim()) return;
    createStory(newTitle.trim());
    setIsCreating(false);
    setNewTitle('');
    onSelectStory(); // Let App know we want to go inside
  };

  const handleSelect = (id: string) => {
    if (editingStoryId) return; // Prevent navigation when clicking card during edit
    setActiveStoryId(id);
    onSelectStory();
  };

  const handleStartEdit = (e: React.MouseEvent, id: string, currentTitle: string) => {
    e.stopPropagation();
    setEditingStoryId(id);
    setEditTitle(currentTitle);
  };

  const handleSaveEdit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (editingStoryId && editTitle.trim()) {
      updateStoryById(editingStoryId, { title: editTitle.trim() });
    }
    setEditingStoryId(null);
  };

  useEffect(() => {
    if (editingStoryId && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingStoryId]);

  return (
    <div className="h-full w-full overflow-y-auto px-12 py-12 flex flex-col items-center">
      <div className="max-w-4xl w-full">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-light mb-2 tracking-wide text-[var(--color-glass-text)]">My Library</h2>
            <p className="opacity-60 text-sm">Create and manage your AI-assisted novels.</p>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-6 py-3 bg-[var(--color-glass-accent)] text-white rounded-full font-medium tracking-wide shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:brightness-110 transition-all"
          >
            <Plus size={18} />
            创建新小说
          </button>
        </div>

        {isCreating && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="glass-panel p-8 max-w-md w-full animate-fade-in relative z-50">
              <button 
                onClick={() => { setIsCreating(false); setNewTitle(''); }}
                className="absolute top-4 right-4 opacity-50 hover:opacity-100"
              >
                <X size={20} />
              </button>
              <h3 className="text-xl font-medium mb-4">创建新小说</h3>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="请输入小说名称..."
                className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 outline-none focus:border-[var(--color-glass-accent)] transition-colors mb-6"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate();
                  if (e.key === 'Escape') { setIsCreating(false); setNewTitle(''); }
                }}
              />
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => { setIsCreating(false); setNewTitle(''); }}
                  className="px-4 py-2 rounded-lg opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.1)] transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleCreate}
                  disabled={!newTitle.trim()}
                  className="px-4 py-2 bg-[var(--color-glass-accent)] text-white rounded-lg hover:brightness-110 transition-all disabled:opacity-50"
                >
                  确认创建
                </button>
              </div>
            </div>
          </div>
        )}

        {stories.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 glass-panel border-dashed border-[rgba(255,255,255,0.2)]">
            <BookOpen size={48} className="opacity-20 mb-4" />
            <p className="opacity-50 text-center">你还没有开始创作小说。<br/>点击右上角创建一个吧！</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map(story => (
              <div 
                key={story.id} 
                className="glass-panel p-6 hover:bg-[rgba(255,255,255,0.08)] transition-all cursor-pointer group relative flex flex-col h-48"
                onClick={() => handleSelect(story.id)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="tag bg-[rgba(16,185,129,0.15)] text-[var(--color-glass-accent)]">
                    {story.genre}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => handleStartEdit(e, story.id, story.title)}
                      className="p-1.5 hover:bg-[rgba(255,255,255,0.1)] hover:text-white rounded-lg transition-all"
                      title="重命名"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setStoryToDelete(story.id);
                      }}
                      className="p-1.5 hover:bg-[rgba(255,0,0,0.1)] hover:text-red-400 rounded-lg transition-all"
                      title="删除"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                
                {editingStoryId === story.id ? (
                  <form onSubmit={handleSaveEdit} className="mb-2 relative z-10" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center">
                      <input
                        ref={editInputRef}
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={() => handleSaveEdit()}
                        className="w-full bg-[rgba(255,255,255,0.1)] border border-[rgba(255,255,255,0.2)] rounded px-2 py-1 text-xl font-bold outline-none focus:border-[var(--color-glass-accent)]"
                      />
                      <button 
                        type="submit" 
                        onMouseDown={e => e.preventDefault()} // Prevent blur from firing before click
                        className="absolute right-2 text-[var(--color-glass-accent)] hover:brightness-125"
                      >
                        <Check size={16} />
                      </button>
                    </div>
                  </form>
                ) : (
                  <h3 className="text-xl font-bold mb-2 truncate text-[var(--color-glass-text)]" title={story.title}>
                    {story.title}
                  </h3>
                )}
                
                <p className="text-sm opacity-60 line-clamp-2 mb-auto">
                  {story.outline || story.background || '无大纲，从零开始的创作。'}
                </p>

                <div className="flex items-center gap-2 text-xs opacity-40 mt-4">
                   <Clock size={12} />
                   {new Date(story.updatedAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!storyToDelete}
        title="确认删除小说"
        message="确定要删除这本小说吗？所有章节和设定将被永久删除，无法恢复。"
        onConfirm={() => {
          if (storyToDelete) {
            deleteStory(storyToDelete);
            setStoryToDelete(null);
          }
        }}
        onCancel={() => setStoryToDelete(null)}
      />
    </div>
  );
}
