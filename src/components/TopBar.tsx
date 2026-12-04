import React from 'react';
import { PanelLeft, SquarePen } from 'lucide-react';
import type { NavSection } from '../types/pisces';

interface TopBarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onNewChat: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigate,
  onNewChat,
  onToggleSidebar,
  isSidebarOpen,
}) => {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-white/8 bg-[#060A14]/85 px-4 backdrop-blur-md">
      {/* Left: Sidebar toggle + New chat (when sidebar closed) + Model title */}
      <div className="flex items-center gap-2 shrink-0">
        {!isSidebarOpen && (
          <>
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Open sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9BA8BE] hover:bg-white/6 hover:text-[#E6ECF5] transition-colors cursor-pointer"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onNewChat();
                onNavigate('chat');
              }}
              aria-label="New chat"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9BA8BE] hover:bg-white/6 hover:text-[#E6ECF5] transition-colors cursor-pointer"
            >
              <SquarePen className="h-4 w-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onNavigate('chat')}
          className="px-2 py-1 font-display text-xl font-semibold tracking-tight text-[#E6ECF5] hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Pisces
        </button>
      </div>

      {/* Right: Quiet single-line sanctuary tools */}
      <nav aria-label="Sanctuary tools" className="flex items-center gap-5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('chat')}
          className={`text-xs whitespace-nowrap transition-colors cursor-pointer ${
            activeSection === 'chat'
              ? 'font-semibold text-[#E6ECF5]'
              : 'text-[#9BA8BE] hover:text-[#E6ECF5]'
          }`}
        >
          Chat
        </button>
        <button
          type="button"
          onClick={() => onNavigate('breathe')}
          className={`text-xs whitespace-nowrap transition-colors cursor-pointer ${
            activeSection === 'breathe'
              ? 'font-semibold text-[#E6ECF5]'
              : 'text-[#9BA8BE] hover:text-[#E6ECF5]'
          }`}
        >
          Breathe
        </button>
        <button
          type="button"
          onClick={() => onNavigate('constellation')}
          className={`text-xs whitespace-nowrap transition-colors cursor-pointer ${
            activeSection === 'constellation'
              ? 'font-semibold text-[#E6ECF5]'
              : 'text-[#9BA8BE] hover:text-[#E6ECF5]'
          }`}
        >
          Constellation
        </button>
      </nav>
    </header>
  );
};
