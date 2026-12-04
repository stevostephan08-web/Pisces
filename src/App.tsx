import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientOceanCanvas } from './components/AmbientOceanCanvas';
import { BreathingSanctuary } from './components/BreathingSanctuary';
import { ChatSidebar } from './components/ChatSidebar';
import { ConstellationTracker } from './components/ConstellationTracker';
import { SanctuaryChat } from './components/SanctuaryChat';
import { TopBar } from './components/TopBar';
import { PISCES_STARS } from './data/constellation';
import type {
  BreathingPattern,
  CelestialMoment,
  ChatMessage,
  ChatThread,
  NavSection,
} from './types/pisces';

const STORAGE_KEYS = {
  stars: 'pisces_illuminated_stars_v3',
  moments: 'pisces_celestial_moments_v3',
  threads: 'pisces_chat_threads_v3',
  activeThread: 'pisces_active_thread_v3',
} as const;

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createEmptyThread(): ChatThread {
  return {
    id: `thread_${Date.now()}`,
    title: 'New chat',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

function summarizeThreadTitle(text: string): string {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  return cleaned.length > 36 ? `${cleaned.slice(0, 36)}...` : cleaned;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('chat');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  const [illuminatedStarIds, setIlluminatedStarIds] = useState<string[]>(() =>
    readStoredJson<string[]>(STORAGE_KEYS.stars, ['alrescha']),
  );
  const [moments, setMoments] = useState<CelestialMoment[]>(() =>
    readStoredJson<CelestialMoment[]>(STORAGE_KEYS.moments, []),
  );

  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = readStoredJson<ChatThread[]>(STORAGE_KEYS.threads, []);
    return saved.length > 0 ? saved : [createEmptyThread()];
  });

  const [activeThreadId, setActiveThreadId] = useState<string>(() => {
    const savedId = readStoredJson<string | null>(STORAGE_KEYS.activeThread, null);
    return savedId ?? '';
  });

  const resolvedThread = useMemo(() => {
    return threads.find((t) => t.id === activeThreadId) ?? threads[0];
  }, [threads, activeThreadId]);

  useEffect(() => {
    if (resolvedThread && resolvedThread.id !== activeThreadId) {
      setActiveThreadId(resolvedThread.id);
    }
  }, [resolvedThread, activeThreadId]);

  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [toastStarMessage, setToastStarMessage] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.stars, JSON.stringify(illuminatedStarIds));
    } catch {
      // Ignore storage errors
    }
  }, [illuminatedStarIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.moments, JSON.stringify(moments));
    } catch {
      // Ignore storage errors
    }
  }, [moments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.threads, JSON.stringify(threads));
    } catch {
      // Ignore storage errors
    }
  }, [threads]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeThread, JSON.stringify(activeThreadId));
    } catch {
      // Ignore storage errors
    }
  }, [activeThreadId]);

  useEffect(() => {
    if (!toastStarMessage) return;
    const timer = window.setTimeout(() => setToastStarMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toastStarMessage]);

  const illuminateNextStar = useCallback(
    (source: 'conversation' | 'breathing', summary: string): { id: string; name: string; newlyLit: boolean } => {
      const nextUnlit = PISCES_STARS.find((s) => !illuminatedStarIds.includes(s.id));
      if (nextUnlit) {
        setIlluminatedStarIds((prev) =>
          prev.includes(nextUnlit.id) ? prev : [...prev, nextUnlit.id],
        );
        setMoments((prev) => [
          {
            id: `moment_${Date.now()}`,
            starId: nextUnlit.id,
            source,
            summary,
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ]);
        return { id: nextUnlit.id, name: nextUnlit.name, newlyLit: true };
      }
      const fallbackStar = PISCES_STARS[moments.length % PISCES_STARS.length];
      return { id: fallbackStar.id, name: fallbackStar.name, newlyLit: false };
    },
    [illuminatedStarIds, moments.length],
  );

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  };

  const streamConversation = async (targetThreadId: string, historyForApi: ChatMessage[]) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const assistantId = `m_${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: 'model',
      text: '',
      timestamp: new Date().toISOString(),
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? {
              ...t,
              updatedAt: new Date().toISOString(),
              messages: [...historyForApi, placeholderAssistant],
            }
          : t,
      ),
    );
    setIsStreaming(true);

    try {
      const response = await fetch('/api/pisces/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      if (!response.ok) {
        let errText = 'Unable to reach Pisces right now.';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // Use default message
        }
        throw new Error(errText);
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const event of events) {
          const lines = event.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;
            const parsed = JSON.parse(jsonStr) as {
              text?: string;
              done?: boolean;
              error?: string;
            };
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              accumulated += parsed.text;
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantId ? { ...m, text: accumulated } : m,
                        ),
                      }
                    : t,
                ),
              );
            }
          }
        }
      }

      if (accumulated.trim()) {
        const lit = illuminateNextStar(
          'conversation',
          'Illuminated during a conversation with Pisces.',
        );
        if (lit.newlyLit) {
          setToastStarMessage(`${lit.name} lit in your Pisces sky.`);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // User stopped streaming; keep any partial reply cleanly
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.filter(
                    (m) => !(m.id === assistantId && m.text.trim().length === 0),
                  ),
                }
              : t,
          ),
        );
        return;
      }
      const errMsg =
        err instanceof Error ? err.message : 'Unable to connect to Pisces right now.';
      setChatError(errMsg);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                messages: t.messages.filter(
                  (m) => !(m.id === assistantId && m.text.trim().length === 0),
                ),
              }
            : t,
        ),
      );
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (isStreaming || !resolvedThread) return;
    setChatError(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...resolvedThread.messages, userMsg];
    const nextTitle =
      resolvedThread.messages.length === 0
        ? summarizeThreadTitle(text)
        : resolvedThread.title;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === resolvedThread.id
          ? {
              ...t,
              title: nextTitle,
              updatedAt: new Date().toISOString(),
              messages: nextHistory,
            }
          : t,
      ),
    );

    await streamConversation(resolvedThread.id, nextHistory);
  };

  const handleRegenerateLast = async () => {
    if (isStreaming || !resolvedThread || resolvedThread.messages.length === 0) return;
    setChatError(null);

    const trimmed = [...resolvedThread.messages];
    if (trimmed[trimmed.length - 1].role === 'model') {
      trimmed.pop();
    }
    if (trimmed.length === 0) return;

    await streamConversation(resolvedThread.id, trimmed);
  };

  const handleNewChat = () => {
    if (isStreaming) handleStopStreaming();
    setChatError(null);
    if (resolvedThread && resolvedThread.messages.length === 0) {
      setActiveSection('chat');
      return;
    }
    const fresh = createEmptyThread();
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
    setActiveSection('chat');
  };

  const handleDeleteThread = (threadId: string) => {
    if (isStreaming) return;
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId);
      if (remaining.length === 0) {
        const fresh = createEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (threadId === activeThreadId) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleCompleteBreathing = (pattern: BreathingPattern, cycles: number): string => {
    const lit = illuminateNextStar(
      'breathing',
      `Illuminated by ${cycles} ${cycles === 1 ? 'cycle' : 'cycles'} of ${pattern.name}.`,
    );
    if (lit.newlyLit) {
      setToastStarMessage(`${lit.name} lit in your Pisces sky.`);
    }
    return lit.name;
  };

  const sidebarThreads = useMemo(
    () => threads.filter((t) => t.messages.length > 0),
    [threads],
  );

  return (
    <div className="relative min-h-screen flex bg-[#060A14] text-[#E6ECF5]">
      <AmbientOceanCanvas />

      <div className="relative z-10 flex flex-1 min-h-screen min-w-0">
        <ChatSidebar
          isOpen={isSidebarOpen}
          threads={sidebarThreads}
          activeThreadId={resolvedThread?.id ?? ''}
          illuminatedCount={illuminatedStarIds.length}
          activeSection={activeSection}
          onSelectThread={(id) => {
            setActiveThreadId(id);
            setChatError(null);
          }}
          onNewChat={handleNewChat}
          onDeleteThread={handleDeleteThread}
          onNavigate={setActiveSection}
          onClose={() => setIsSidebarOpen(false)}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <TopBar
            activeSection={activeSection}
            onNavigate={setActiveSection}
            onNewChat={handleNewChat}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            isSidebarOpen={isSidebarOpen}
          />

          <main className="flex-1 flex flex-col">
            {activeSection === 'chat' && (
              <SanctuaryChat
                messages={resolvedThread?.messages ?? []}
                isStreaming={isStreaming}
                chatError={chatError}
                onSendMessage={handleSendMessage}
                onStopStreaming={handleStopStreaming}
                onRegenerateLast={handleRegenerateLast}
                onNavigateBreathe={() => setActiveSection('breathe')}
              />
            )}

            {activeSection === 'breathe' && (
              <BreathingSanctuary
                onCompleteSession={handleCompleteBreathing}
                onReturnToChat={() => setActiveSection('chat')}
              />
            )}

            {activeSection === 'constellation' && (
              <ConstellationTracker
                illuminatedStarIds={illuminatedStarIds}
                moments={moments}
                onReturnToChat={() => setActiveSection('chat')}
              />
            )}
          </main>
        </div>
      </div>

      {toastStarMessage && (
        <div className="fixed bottom-24 right-6 z-40 max-w-sm rounded-lg border border-[#5EEAD4]/35 bg-[#0B1222]/95 px-4 py-2.5 text-xs text-[#E6ECF5] shadow-lg backdrop-blur-md">
          <div className="flex items-center justify-between gap-4">
            <span>{toastStarMessage}</span>
            <button
              type="button"
              onClick={() => {
                setToastStarMessage(null);
                setActiveSection('constellation');
              }}
              className="text-[#5EEAD4] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Sky
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
