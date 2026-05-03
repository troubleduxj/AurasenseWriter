import { BookOpen, LogOut, Moon, Sun, User as UserIcon, Library, PenTool } from 'lucide-react';
import { User } from 'firebase/auth';
import { useStoryStore } from '../store/useStoryStore';

interface Props {
  user: User;
  onLogout: () => void;
  onGoToLibrary: () => void;
  onGoToWorkspace: () => void;
  currentView: string;
}

export function Header({ user, onLogout, onGoToLibrary, onGoToWorkspace, currentView }: Props) {
  const { stories, activeStoryId } = useStoryStore();
  const activeStory = stories.find(s => s.id === activeStoryId);

  return (
    <header className="h-14 border-b border-[rgba(255,255,255,0.05)] bg-[rgba(0,0,0,0.2)] backdrop-blur-md flex items-center justify-between px-6 z-20 flex-shrink-0">
      {/* Left: Branding & Global Nav */}
      <div className="flex items-center gap-6 overflow-hidden">
        <div 
          className="flex items-center gap-3 cursor-pointer group pr-4 border-r border-[rgba(255,255,255,0.1)] flex-shrink-0"
          onClick={onGoToLibrary}
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--color-glass-accent)] flex items-center justify-center text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] font-bold group-hover:scale-105 transition-transform">
            <BookOpen size={16} />
          </div>
          <h1 className="text-lg font-bold tracking-wider text-white hidden sm:block">NovelOS</h1>
        </div>

        <nav className="flex items-center gap-4 sm:gap-6 flex-shrink-0">
          <button 
            onClick={onGoToLibrary}
            className={`flex items-center gap-2 text-sm transition-all ${currentView === 'library' ? 'text-[var(--color-glass-accent)] font-medium' : 'text-[rgba(255,255,255,0.6)] hover:text-white'}`}
          >
            <Library size={16} />
            <span className="hidden sm:inline">书架</span>
          </button>
          
          <button 
            onClick={() => {
              if (activeStoryId) {
                onGoToWorkspace();
              }
            }}
            disabled={!activeStoryId}
            className={`flex items-center gap-2 text-sm transition-all ${['desk', 'inspiration', 'archive', 'autopilot'].includes(currentView) ? 'text-[var(--color-glass-accent)] font-medium' : 'text-[rgba(255,255,255,0.6)] hover:text-white'} ${!activeStoryId ? 'opacity-30 cursor-not-allowed' : ''}`}
          >
            <PenTool size={16} />
            写作空间
          </button>
        </nav>
      </div>

      {/* Center: Context (Optional) */}
      <div className="flex items-center flex-1 justify-center px-4 overflow-hidden">
        {currentView !== 'library' && activeStory && (
          <span className="text-sm font-medium text-[rgba(255,255,255,0.9)] truncate bg-[rgba(255,255,255,0.05)] px-3 py-1 rounded-full border border-[rgba(255,255,255,0.05)]">
            {activeStory.title}
          </span>
        )}
      </div>

      {/* Right: Actions & User Info */}
      <div className="flex items-center gap-4">
        {/* Theme Toggle placeholder */}
        <button className="p-2 text-[rgba(255,255,255,0.6)] hover:text-white hover:bg-[rgba(255,255,255,0.1)] rounded-full transition-all">
          <Moon size={18} />
        </button>

        <div className="h-4 w-px bg-[rgba(255,255,255,0.2)] mx-1"></div>

        {/* User Profile */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center text-white border border-[rgba(255,255,255,0.05)]">
            {user.photoURL ? (
              <img src={user.photoURL} alt="User" className="w-full h-full rounded-full object-cover" />
            ) : (
              <UserIcon size={16} className="opacity-70" />
            )}
          </div>
          <span className="text-sm text-[rgba(255,255,255,0.8)] hidden sm:block max-w-[120px] truncate">
            {user.displayName || user.email?.split('@')[0]}
          </span>
        </div>

        <button 
          onClick={onLogout}
          className="p-2 text-[rgba(255,255,255,0.6)] hover:text-red-400 hover:bg-[rgba(255,0,0,0.1)] rounded-full transition-all ml-1"
          title="退出登录"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
