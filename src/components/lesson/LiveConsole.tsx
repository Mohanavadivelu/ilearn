'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { LogEntry } from '@/engine/types';

export function LiveConsole({
  title,
  command,
  entries,
  live,
}: {
  title: string;
  command: string;
  entries: LogEntry[];
  live: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [entries]);

  return (
    <div className={`log-strip${expanded ? ' exp' : ''}`}>
      <div className="log-hd">
        <span>{title}</span>
        <span className="cmd">{command}</span>
        <span className={`live-pill${live ? '' : ' idle'}`}>
          <i />
          <span>{live ? 'LIVE' : 'DONE'}</span>
        </span>
        <button
          className="log-act"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? 'Collapse' : 'Expand'}
        </button>
      </div>
      <div className="log" ref={bodyRef}>
        {entries.map((e) => (
          <div key={e.id}>
            <span className="t">{e.time}</span>
            {'  '}
            {e.kind === 'ac' || e.kind === 'nt' ? (
              <span className={e.kind}>{e.message}</span>
            ) : (
              <>
                <span className="g">{e.tag}</span>
                {'  '}
                <span className={e.kind === 'cb' ? (e.linkKind === 'dn' ? 'dn' : 'up') : ''}>
                  {e.message}
                </span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
