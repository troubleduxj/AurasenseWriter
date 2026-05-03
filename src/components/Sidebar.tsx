import { useState } from "react";
import {
  Lightbulb,
  PenTool,
  Library as LibraryIcon,
  Plus,
  FileText,
  Bot,
  Trash2,
  PieChart,
  Download
} from "lucide-react";
import { ViewType } from "../App";
import { useStoryStore } from "../store/useStoryStore";
import { ConfirmDialog } from "./ConfirmDialog";

interface SidebarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
}

export function Sidebar({ currentView, setCurrentView }: SidebarProps) {
  const [chapterToDelete, setChapterToDelete] = useState<string | null>(null);

  const navItems = [
    { id: "inspiration", label: "灵感孵化", icon: Lightbulb },
    { id: "desk", label: "导演工作台", icon: PenTool },
    { id: "archive", label: "角色与设定", icon: LibraryIcon },
    { id: "visualizer", label: "可视化工作台", icon: PieChart },
    { id: "autopilot", label: "自动驾驶", icon: Bot },
  ] as const;

  const {
    stories,
    activeStoryId,
    activeChapterId,
    setActiveChapterId,
    addChapter,
  } = useStoryStore();

  const activeStory = stories.find((s) => s.id === activeStoryId);

  const handleAddChapter = () => {
    if (!activeStory) return;
    const newChapterTitle = `第${activeStory.chapters.length + 1}章`;
    addChapter({
      title: newChapterTitle,
      content: "",
      summary: "",
    });
    setCurrentView("desk");
  };

  const handleExport = () => {
    if (!activeStory) return;
    let md = `# ${activeStory.title}\n\n`;
    if (activeStory.background) {
      md += `## 背景与大纲\n\n${activeStory.background}\n\n`;
    }
    activeStory.chapters.forEach(c => {
      md += `## ${c.title}\n\n${c.content}\n\n`;
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeStory.title}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-64 glass-panel flex flex-col p-5 rounded-2xl border border-[rgba(255,255,255,0.05)] bg-[rgba(255,255,255,0.02)] shrink-0">
      {/* Project Outline Section */}
      <div className="mb-2 uppercase text-[10px] font-bold tracking-wider opacity-40 px-2 mt-2">
        Workspace
      </div>
      <nav className="w-full space-y-1 mb-8">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id as ViewType)}
            className={`w-full flex items-center gap-3 sidebar-item ${
              currentView === item.id
                ? "bg-[rgba(16,185,129,0.15)] text-[var(--color-glass-accent)]"
                : "text-[var(--color-glass-text)] opacity-70"
            }`}
          >
            <item.icon size={16} />
            <span className="tracking-wide text-[13px] font-medium">
              {item.label}
            </span>
          </button>
        ))}
      </nav>

      {/* Chapters Section */}
      {activeStory && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-2 mb-2">
            <div className="uppercase text-[10px] font-bold tracking-wider opacity-40">
              Manuscript
            </div>
            <button
              onClick={handleAddChapter}
              className="opacity-50 hover:opacity-100 hover:text-[var(--color-glass-accent)] transition-colors p-1"
              title="新增章节"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="flex-1 flex flex-col gap-1 overflow-y-auto custom-scrollbar pr-1 pb-16">
            {activeStory.chapters.map((chapter, index) => (
              <div
                key={chapter.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", chapter.id);
                  e.currentTarget.classList.add("opacity-50");
                }}
                onDragEnd={(e) => {
                  e.currentTarget.classList.remove("opacity-50");
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.add(
                    "border-t-[var(--color-glass-accent)]",
                  );
                }}
                onDragLeave={(e) => {
                  e.currentTarget.classList.remove(
                    "border-t-[var(--color-glass-accent)]",
                  );
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove(
                    "border-t-[var(--color-glass-accent)]",
                  );
                  const draggedId = e.dataTransfer.getData("text/plain");
                  if (draggedId !== chapter.id) {
                    const draggedIndex = activeStory.chapters.findIndex(
                      (c) => c.id === draggedId,
                    );
                    if (draggedIndex > -1) {
                      useStoryStore
                        .getState()
                        .reorderChapters(activeStory.id, draggedIndex, index);
                    }
                  }
                }}
                className={`w-full flex items-center justify-between gap-2 sidebar-item text-left cursor-grab active:cursor-grabbing border-t-2 border-transparent transition-all group ${
                  currentView === "desk" && activeChapterId === chapter.id
                    ? "bg-[rgba(16,185,129,0.1)] text-[var(--color-glass-accent)] font-medium border border-[rgba(16,185,129,0.2)]"
                    : "text-[var(--color-glass-text)] opacity-70 hover:bg-[rgba(255,255,255,0.05)]"
                }`}
              >
                <div
                  className="flex items-center gap-3 flex-1 min-w-0 pr-2"
                  onClick={() => {
                    setActiveChapterId(chapter.id);
                    setCurrentView("desk");
                  }}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${currentView === "desk" && activeChapterId === chapter.id ? "bg-[var(--color-glass-accent)]" : "bg-[rgba(255,255,255,0.2)]"}`}
                  />
                  <span className="tracking-wide text-[13px] truncate flex-1 pointer-events-none">
                    {chapter.title}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setChapterToDelete(chapter.id);
                  }}
                  className="p-1 opacity-0 group-hover:opacity-100 hover:bg-[rgba(255,0,0,0.1)] hover:text-red-400 rounded transition-all text-[rgba(255,255,255,0.4)] flex-shrink-0"
                  title="删除章节"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          
          <div className="pt-4 border-t border-[rgba(255,255,255,0.05)] mt-auto flex-shrink-0">
             <button
                onClick={handleExport}
                className="w-full py-2.5 rounded-lg border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.02)] text-xs text-[var(--color-glass-text)] opacity-70 hover:opacity-100 hover:bg-[rgba(255,255,255,0.1)] transition-all flex items-center justify-center gap-2"
             >
                <Download size={14} /> 编译导出 (Markdown)
             </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!chapterToDelete}
        title="确认删除章节"
        message="确定要删除这一章吗？如果有许多草稿，数据将不可恢复。"
        onConfirm={() => {
          if (chapterToDelete) {
            useStoryStore.getState().deleteChapter(chapterToDelete);
            setChapterToDelete(null);
          }
        }}
        onCancel={() => setChapterToDelete(null)}
      />
    </div>
  );
}
