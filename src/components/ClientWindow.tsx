import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { BuildRecord, EaglerVersion } from '../types';
import { Icon } from './Icon';
import { Logo } from './Logo';
import '../client-dock.css';

export function ClientWindow({
  build,
  version,
  launchUrl,
  onClose,
}: {
  build: BuildRecord;
  version: EaglerVersion;
  launchUrl: string;
  onClose: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [session, setSession] = useState(0);
  const [sessionSrc, setSessionSrc] = useState(launchUrl);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setSessionSrc(launchUrl);
  }, [launchUrl]);

  // Hand focus back to the launcher when the frame closes so keyboard users
  // are not dropped on the document body.
  useEffect(
    () => () => {
      requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>('.btn-play')?.focus();
      });
    },
    [],
  );

  useEffect(() => {
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, [session]);

  const reload = () => {
    // The Click GUI updates the frame URL with history.replaceState. Reload the
    // live URL so the module changes made in game survive a restart.
    let next = launchUrl;
    try {
      const live = frameRef.current?.contentWindow?.location.href;
      if (live && /^https?:/i.test(live)) next = live;
    } catch {
      /* cross-origin frames cannot be read; use the launch URL */
    }
    setSessionSrc(next);
    setLoaded(false);
    setSession((value) => value + 1);
  };

  return (
    <div
      className="client-window"
      role="dialog"
      aria-modal="true"
      aria-label={`Lapis Client — Eaglercraft ${version.id}`}
      style={
        {
          '--accent': version.accent,
          '--accent-deep': version.accentDeep,
          '--accent-ink': version.accentInk ?? '#ffffff',
        } as CSSProperties
      }
    >
      <div className="client-dock">
        <button
          type="button"
          className="client-btn"
          onClick={reload}
          title="Restart client"
          aria-label="Restart client"
        >
          <Icon name="refresh" size={14} />
        </button>
        <button
          type="button"
          className="client-btn client-btn--close"
          onClick={onClose}
          title="Close client"
          aria-label="Close client"
        >
          <Icon name="x" size={14} />
        </button>
      </div>

      <div className="client-stage">
        <iframe
          key={session}
          ref={frameRef}
          className="client-iframe"
          src={sessionSrc}
          title={`Lapis Client — modified Eaglercraft ${version.id}`}
          allow="autoplay; gamepad"
          allowFullScreen
          onLoad={() => {
            setLoaded(true);
            frameRef.current?.focus();
          }}
        />

        {!loaded && (
          <div className="client-loading">
            <span className="client-loading-gem">
              <Logo size={54} />
            </span>
            <span className="client-loading-eyebrow">LAPIS CLIENT // LOCAL BOOT</span>
            <strong>Starting Eaglercraft {version.id}</strong>
            <p>
              Loading the locally hosted, Lapis-modified client. No redirects — the game runs
              inside this page.
            </p>
            <span className="client-loading-bar">
              <i />
            </span>
            <span className="client-loading-note">
              {version.size} · {version.engine} · build {build.id}
              {slow ? ' · still unpacking, almost there' : ''}
            </span>
            {slow && (
              <button type="button" className="client-retry" onClick={reload}>
                Reload client
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
