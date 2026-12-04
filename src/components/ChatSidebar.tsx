import React, { useMemo } from 'react';
import { PanelLeftClose, Sparkles, SquarePen, Trash2, Wind } from 'lucide-react';
import { PISCES_STARS } from '../data/constellation';
import type { ChatThread, NavSection } from '../types/pisces';

interface ChatSidebarProps {
  isOpen: boolean;
  threads: ChatThread[];
  activeThreadId: string;
  illuminatedCount: number;
  activeSection: NavSection;
  onSelectThread: (threadId: string) => void;
  onNewChat: () => void;
  onDeleteThread: (threadId: string) => void;
  onNavigate: (section: NavSection) => void;
  onClose: () => void;
}

function getDateBucket(isoString: string): 'Today' | 'Yesterday' | 'Previous' {
  const date = new Date(isoString);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 86_400_000;
  const t = date.getTime();
  if (t >= startToday) return 'Today';
  if (t >= startYesterday) return 'Yesterday';
  return 'Previous';
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  isOpen,
  threads,
  activeThreadId,
  illuminatedCount,
  activeSection,
  onSelectThread,
  onNewChat,
  onDeleteThread,
  onNavigate,
  onClose,
}) => {
  const grouped = useMemo(() => {
    const groups: Record<'Today' | 'Yesterday' | 'Previous', ChatThread[]> = {
      Today: [],
      Yesterday: [],
      Previous: [],
    };
    for (const thread of threads) {
      groups[getDateBucket(thread.updatedAt)].push(thread);
    }
    return groups;
  }, [threads]);

  if (!isOpen) return null;

  const bucketOrder: Array<'Today' | 'Yesterday' | 'Previous'> = [
    'Today',
    'Yesterday',
    'Previous',
  ];

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
      />

      <aside
        aria-label="Chat history"
        className="fixed lg:static inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col border-r border-white/8 bg-[#050811] lg:bg-[#070B15]/90"
      >
        {/* ChatGPT-style top action row inside sidebar */}
        <div className="flex h-14 items-center justify-between px-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9BA8BE] hover:bg-white/6 hover:text-[#E6ECF5] transition-colors cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              onNewChat();
              onNavigate('chat');
              if (window.innerWidth < 1024) onClose();
            }}
            aria-label="New chat"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9BA8BE] hover:bg-white/6 hover:text-[#E6ECF5] transition-colors cursor-pointer"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </div>

        {/* New chat row */}
        <div className="px-2.5 pb-2">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onNavigate('chat');
              if (window.innerWidth < 1024) onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#E6ECF5] hover:bg-white/6 transition-colors cursor-pointer"
          >
            <SquarePen className="h-3.5 w-3.5 text-[#5EEAD4]" />
            <span>New chat</span>
          </button>
        </div>

        {/* Date-grouped thread list */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
          {threads.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-[#6E7C94]">
              No previous chats yet.
            </p>
          ) : (
            bucketOrder.map((bucket) => {
              const items = grouped[bucket];
              if (items.length === 0) return null;
              return (
                <div key={bucket}>
                  <p className="px-2.5 pb-1 text-[11px] font-medium text-[#7D8BA3]">
                    {bucket}
                  </p>
                  <div className="space-y-0.5">
                    {items.map((thread) => {
                      const isActive =
                        thread.id === activeThreadId && activeSection === 'chat';
                      return (
                        <div
                          key={thread.id}
                          className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                            isActive
                              ? 'bg-[#141E33] text-[#E6ECF5]'
                              : 'text-[#B3BFD2] hover:bg-white/5 hover:text-[#E6ECF5]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectThread(thread.id);
                              onNavigate('chat');
                              if (window.innerWidth < 1024) onClose();
                            }}
                            className="flex-1 truncate text-left cursor-pointer"
                          >
                            {thread.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteThread(thread.id)}
                            aria-label={`Delete ${thread.title}`}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[#7D8BA3] hover:text-rose-300 transition-opacity cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Sanctuary Links */}
        <div className="border-t border-white/8 p-2.5 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('breathe');
              if (window.innerWidth < 1024) onClose();
            }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
              activeSection === 'breathe'
                ? 'bg-[#141E33] text-[#E6ECF5]'
                : 'text-[#B3BFD2] hover:bg-white/5 hover:text-[#E6ECF5]'
            }`}
          >
            <Wind className="h-3.5 w-3.5 text-[#5EEAD4]" />
            <span>Guided Breathing</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('constellation');
              if (window.innerWidth < 1024) onClose();
            }}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
              activeSection === 'constellation'
                ? 'bg-[#141E33] text-[#E6ECF5]'
                : 'text-[#B3BFD2] hover:bg-white/5 hover:text-[#E6ECF5]'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Sparkles className="h-3.5 w-3.5 text-[#E2C275]" />
              <span>Pisces Sky</span>
            </span>
            <span className="font-mono-tabular text-[11px] text-[#7D8BA3]">
              {illuminatedCount}/{PISCES_STARS.length}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
