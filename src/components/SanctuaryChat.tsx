import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Copy, RotateCw, Square, ThumbsUp, Wind } from 'lucide-react';
import { SANCTUARY_PROMPTS } from '../data/constellation';
import type { ChatMessage } from '../types/pisces';

interface SanctuaryChatProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  chatError: string | null;
  onSendMessage: (text: string) => void;
  onStopStreaming: () => void;
  onRegenerateLast: () => void;
  onNavigateBreathe: () => void;
}

export const SanctuaryChat: React.FC<SanctuaryChatProps> = ({
  messages,
  isStreaming,
  chatError,
  onSendMessage,
  onStopStreaming,
  onRegenerateLast,
  onNavigateBreathe,
}) => {
  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [emblemError, setEmblemError] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [messages.length === 0]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  const handleResizeInput = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed || isStreaming) return;
    onSendMessage(trimmed);
    setDraft('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      onStopStreaming();
      return;
    }
    submitDraft();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitDraft();
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const piscesAvatar = (
    <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#0A1324]">
      {!emblemError ? (
        <img
          src="/src/assets/images/pisces_constellation_emblem_1796378347349.jpg"
          alt="Pisces"
          referrerPolicy="no-referrer"
          onError={() => setEmblemError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-xs text-[#E2C275]">
          ♓
        </div>
      )}
    </div>
  );

  const composerBox = (
    <form onSubmit={handleSubmit} className="w-full max-w-[768px] mx-auto">
      <div className="rounded-3xl border border-white/12 bg-[#0E1628]/95 px-4 pt-3 pb-2.5 shadow-lg focus-within:border-white/25 transition-colors">
        <label htmlFor="pisces-chat-input" className="sr-only">
          Message Pisces
        </label>
        <textarea
          ref={textareaRef}
          id="pisces-chat-input"
          rows={1}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            handleResizeInput(e.target);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Message Pisces"
          className="max-h-44 w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#ECEFF4] placeholder-[#7B89A1] focus:outline-none"
        />

        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onNavigateBreathe}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-xs text-[#B3BFD2] hover:border-[#5EEAD4]/35 hover:text-[#E6ECF5] transition-colors cursor-pointer"
          >
            <Wind className="h-3.5 w-3.5 text-[#5EEAD4]" />
            <span>Breathe</span>
          </button>

          {isStreaming ? (
            <button
              type="submit"
              aria-label="Stop generating"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6ECF5] text-[#060A14] hover:bg-white transition-colors cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6ECF5] text-[#060A14] hover:bg-white transition-colors disabled:bg-white/15 disabled:text-[#6E7C94] disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-[#7D8BA3]">
        Pisces offers supportive conversation, not clinical care · Need immediate help? Call or text 988 or visit findahelpline.com
      </p>
    </form>
  );

  // Classic ChatGPT Empty Centered Screen
  if (messages.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-[768px] flex flex-col items-center">
          <h1 className="mb-7 text-center font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#ECEFF4] [text-wrap:balance]">
            What&apos;s on your mind today?
          </h1>

          {composerBox}

          {chatError && (
            <div
              role="alert"
              className="mt-4 w-full rounded-xl border border-rose-400/30 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200"
            >
              {chatError}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {SANCTUARY_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSendMessage(prompt)}
                className="rounded-xl border border-white/10 bg-[#0C1323]/80 px-3.5 py-2 text-xs text-[#B8C4D8] hover:border-white/25 hover:bg-[#131D34] hover:text-[#ECEFF4] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Active ChatGPT Conversation View
  const lastModelIndex = [...messages].reverse().findIndex((m) => m.role === 'model');
  const lastModelId =
    lastModelIndex >= 0 ? messages[messages.length - 1 - lastModelIndex].id : null;

  return (
    <section className="flex flex-1 flex-col h-[calc(100vh-56px)]">
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="mx-auto max-w-[768px] space-y-6">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';

            if (isUser) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[80%] sm:max-w-[72%] rounded-3xl bg-[#16223B] px-5 py-3 text-[15px] leading-relaxed text-[#ECEFF4] whitespace-pre-wrap">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const isThisStreaming = isStreaming && msg.id === lastModelId;
            const liked = Boolean(likedIds[msg.id]);

            return (
              <div key={msg.id} className="flex items-start gap-4 group">
                <div className="mt-0.5">{piscesAvatar}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15.5px] leading-7 text-[#E6ECF5] whitespace-pre-wrap">
                    {msg.text ? (
                      <>
                        {msg.text}
                        {isThisStreaming && (
                          <span
                            aria-hidden="true"
                            className="ml-1 inline-block h-4 w-1.5 translate-y-0.5 bg-[#5EEAD4]/80"
                          />
                        )}
                      </>
                    ) : (
                      <span className="text-sm text-[#8E9BB3]">Thinking...</span>
                    )}
                  </div>

                  {msg.text && !isThisStreaming && (
                    <div className="mt-2 flex items-center gap-1 text-[#8E9BB3]">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        aria-label="Copy response"
                        className="inline-flex items-center gap-1 rounded-md p-1.5 text-[11px] hover:bg-white/6 hover:text-[#E6ECF5] transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-[#5EEAD4]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleLike(msg.id)}
                        aria-label="Helpful response"
                        aria-pressed={liked}
                        className={`inline-flex items-center gap-1 rounded-md p-1.5 text-[11px] hover:bg-white/6 transition-colors cursor-pointer ${
                          liked ? 'text-[#5EEAD4]' : 'hover:text-[#E6ECF5]'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>

                      {msg.id === lastModelId && (
                        <button
                          type="button"
                          onClick={onRegenerateLast}
                          aria-label="Regenerate response"
                          className="inline-flex items-center gap-1 rounded-md p-1.5 text-[11px] hover:bg-white/6 hover:text-[#E6ECF5] transition-colors cursor-pointer"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {chatError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200"
            >
              {chatError}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Fixed-Feeling ChatGPT Composer */}
      <div className="px-4 sm:px-6 pb-3 pt-2 bg-gradient-to-t from-[#060A14] via-[#060A14]/92 to-transparent">
        {composerBox}
      </div>
    </section>
  );
};
