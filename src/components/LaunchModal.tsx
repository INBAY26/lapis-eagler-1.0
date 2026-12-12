import { useEffect, useRef, useState } from 'react';
import type { BuildRecord, EaglerVersion } from '../types';
import { isJavaServer } from '../lib/build';
import { Icon } from './Icon';

export function LaunchModal({
  build,
  version,
  onClose,
  onEnter,
}: {
  build: BuildRecord;
  version: EaglerVersion;
  onClose: () => void;
  onEnter: () => void;
}) {
  const liveModules = build.modules.length;
  const javaServer = isJavaServer(build.server);
  const steps = javaServer
    ? [
        { label: 'Loading Wispcraft Java client', detail: 'Eaglercraft 26.3 · Wispcraft' },
        {
          label: 'Adding the server entry',
          detail: build.server.replace(/^java:\/\//i, ''),
        },
        { label: 'Preparing Microsoft sign-in', detail: 'Paid Java account required' },
        { label: 'Opening Wisp relay', detail: 'wss://anura.pro/' },
        { label: 'Composing build manifest', detail: build.id },
      ]
    : [
        { label: 'Resolving local client', detail: `${version.id} · ${version.engine}` },
        {
          label: 'Binding Eagler protocol',
          detail: `${version.protocol}${version.pvn ? ` · PVN ${version.pvn}` : ''}`,
        },
        {
          label: 'Attaching Lapis modules',
          detail: liveModules ? `${liveModules} live in the client` : 'none selected',
        },
        {
          label: 'Indexing mod library',
          detail: build.mods.length ? `${build.mods.length} entries` : 'library empty',
        },
        { label: 'Composing build manifest', detail: build.id },
      ];
  const [step, setStep] = useState(0);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const ready = step >= steps.length;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !modalRef.current) return;
      const focusables = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setStep((value) => value + 1), 260);
    return () => window.clearTimeout(timer);
  }, [step, ready]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="build-modal-title"
      >
        <button ref={closeRef} type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <Icon name="x" size={16} />
        </button>

        <span className="modal-eyebrow">
          <Icon name="terminal" size={12} /> LAPIS BUILD PIPELINE
        </span>
        <h2 id="build-modal-title">
          {ready ? (javaServer ? 'Java client ready.' : 'Build ready.') : 'Preparing client…'}
        </h2>
        <p className="modal-sub">
          {version.id} · {version.codename} · {build.username}
          {build.server
            ? ` · ${javaServer ? 'JAVA ' : ''}${build.server.replace(/^(?:wss?|java):\/\//, '')}`
            : ' · singleplayer'}
        </p>

        <div className="build-log">
          {steps.map((item, index) => (
            <div className={`log-line${index > step ? ' is-pending' : ''}`} key={item.label}>
              <span className={`log-status${index < step ? ' is-done' : index === step ? ' is-live' : ''}`}>
                {index < step ? (
                  <Icon name="check" size={11} />
                ) : index === step && !ready ? (
                  <span className="spinner spinner--tiny" />
                ) : (
                  <span className="log-dot" />
                )}
              </span>
              <span className="log-label">{item.label}</span>
              <span className="log-detail">{item.detail}</span>
            </div>
          ))}
          <div className="build-progress">
            <span style={{ width: `${Math.min(step / steps.length, 1) * 100}%` }} />
          </div>
        </div>

        {ready ? (
          <div className="modal-ready">
            <div className="ready-summary">
              <div>
                <span>BUILD ID</span>
                <strong>{build.id}</strong>
              </div>
              <div>
                <span>LOADOUT</span>
                <strong>{build.modules.length}</strong>
              </div>
              <div>
                <span>MODS</span>
                <strong>{build.mods.length}</strong>
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-enter" onClick={onEnter}>
              {javaServer ? 'Open Java client' : 'Enter world'}
              <Icon name="play" size={15} />
            </button>
            <div className="modal-actions modal-actions--single">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Back to launcher
              </button>
            </div>
            <p className="modal-note">
              {javaServer
                ? 'The Java client opens with Wispcraft. Sign in with a Microsoft account that owns Minecraft: Java Edition, then choose the server in Multiplayer. The Wisp relay carries the login handshake.'
                : 'The client boots inside Lapis from a locally hosted, modified Eaglercraft build. No redirects and no new tab.'}
            </p>
          </div>
        ) : (
          <p className="modal-note">
            Composing the launch profile from your selected build. This stays on your device.
          </p>
        )}
      </div>
    </div>
  );
}
