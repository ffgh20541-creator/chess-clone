import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';

/** Чат партии (онлайн-режим). */
export function Chat() {
  const chat = useGameStore((s) => s.chat);
  const bridge = useGameStore((s) => s.onlineBridge);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  const send = () => {
    const t = text.trim();
    if (!t) return;
    bridge?.sendChat(t);
    setText('');
  };

  return (
    <div className="flex flex-col rounded-lg bg-panel">
      <div className="border-b border-edge px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-ink-dim">
        Чат
      </div>
      <div ref={listRef} className="flex max-h-28 flex-col gap-0.5 overflow-y-auto px-3 py-2 text-sm">
        {chat.length === 0 && <span className="text-ink-dim">Сообщений пока нет</span>}
        {chat.map((m) => (
          <div key={m.at} className="break-words leading-snug">
            {m.color === 'system' ? (
              <span className="italic text-ink-dim">{m.text}</span>
            ) : (
              <>
                <b className={m.color === 'w' ? 'text-sq-light' : 'text-ink-dim'}>{m.from}: </b>
                {m.text}
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2 border-t border-edge p-2">
        <input
          value={text}
          maxLength={300}
          placeholder="Сообщение…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send();
          }}
          className="min-w-0 flex-1 rounded bg-panel-deep px-2 py-1.5 text-sm outline-none placeholder:text-ink-dim focus:ring-1 focus:ring-accent"
        />
        <button
          type="button"
          onClick={send}
          className="rounded bg-raised px-3 text-sm font-semibold text-ink transition hover:bg-edge"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
