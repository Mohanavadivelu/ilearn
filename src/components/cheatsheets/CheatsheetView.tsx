'use client';

import Link from 'next/link';
import React from 'react';
import { activeCourse } from '@/content/registry';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';

export function CheatsheetView() {
  const { showToast } = useAppStore();
  const cs = activeCourse.cheatsheet;

  const copyCommand = (cmd: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard
        .writeText(cmd)
        .then(() => showToast(`Copied: ${cmd}`))
        .catch(() => showToast(cmd));
    } else {
      showToast(cmd);
    }
  };

  return (
    <main className="subpage">
      <div className="sp-hd">
        <div>
          <p className="crumb">{cs.crumb}</p>
          <h1>{cs.title}</h1>
          <p>{cs.subtitle}</p>
        </div>
        <Link className="btn" href={`/lessons/${activeCourse.defaultLessonId}/`}>
          <Icon name="left" />
          Back to Lessons
        </Link>
      </div>

      <div className="cs-grid">
        <div className="card cs-card full">
          <h2>
            <Icon name="grid" />
            All 5 Android Components at a Glance
          </h2>
          <table className="cs-tbl">
            <thead>
              <tr>
                <th>Component</th>
                <th>Default Thread</th>
                <th>Triggered By</th>
                <th>Top Pitfall</th>
                <th>Modern Best Practice</th>
              </tr>
            </thead>
            <tbody>
              {cs.componentSummary.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link
                      href={`/lessons/${row.id}/`}
                      style={{ fontWeight: 800, textDecoration: 'underline' }}
                    >
                      {row.title}
                    </Link>
                  </td>
                  <td>
                    <code>{row.thread}</code>
                  </td>
                  <td>{row.startedBy}</td>
                  <td>{row.pitfall}</td>
                  <td>{row.modernBest}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card cs-card full">
          <h2>
            <Icon name="layers" />
            What Survives What?
          </h2>
          <table className="cs-tbl">
            <thead>
              <tr>
                <th>Storage Mechanism</th>
                <th>Home &amp; Return</th>
                <th>Config Change (Rotate)</th>
                <th>Process Death (lmkd)</th>
                <th>Best Used For</th>
              </tr>
            </thead>
            <tbody>
              {cs.survivalRows.map((row) => (
                <tr key={row.mechanism}>
                  <td>
                    <code>{row.mechanism}</code>
                  </td>
                  <td>
                    <span className={row.homeReturn ? 'pill-ok' : 'pill-no'}>
                      {row.homeReturn ? 'Survives' : 'Lost'}
                    </span>
                  </td>
                  <td>
                    <span className={row.configChange ? 'pill-ok' : 'pill-no'}>
                      {row.configChange ? 'Survives' : 'Lost'}
                    </span>
                  </td>
                  <td>
                    <span className={row.processDeath ? 'pill-ok' : 'pill-no'}>
                      {row.processDeath ? 'Survives' : 'Lost'}
                    </span>
                  </td>
                  <td>{row.bestFor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card cs-card">
          <h2>
            <Icon name="list" />
            Callback Order by Scenario
          </h2>
          <table className="cs-tbl">
            <thead>
              <tr>
                <th>User Action</th>
                <th>Callbacks Fired</th>
              </tr>
            </thead>
            <tbody>
              {cs.callbackRows.map((row) => (
                <tr key={row.action}>
                  <td>{row.action}</td>
                  <td dangerouslySetInnerHTML={{ __html: row.callbacksHtml }} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card cs-card">
          <h2>
            <Icon name="cpu" />
            Essential adb Commands
          </h2>
          <div className="cmd-list">
            {cs.adbCommands.map((c) => (
              <div key={c.command} className="cmd-row">
                <div>
                  <code>{c.command}</code>
                  <small>{c.description}</small>
                </div>
                <button onClick={() => copyCommand(c.command)}>Copy</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
