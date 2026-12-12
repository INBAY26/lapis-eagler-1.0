import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { BuildRecord, EaglerVersion } from '../types';
import { MODULES } from '../data/modules';
import { isJavaServer, normalizeServer, validateUsername } from '../lib/build';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Gem';
import { SkinPreview } from '../components/SkinPreview';
import { cx } from '../lib/utils';
import splashLines from '../data/splashes.json';

const SPLASH_LINES = splashLines.map((line) => line.toUpperCase());
const JAVA_PRESETS = [
  { label: 'DONUT SMP', host: 'donutsmp.net' },
  { label: 'MACE SMP', host: 'macesmp.net' },
];

interface PlayScreenProps {
  version: EaglerVersion;
  versions: EaglerVersion[];
  onVersion: (id: string) => void;
  username: string;
  onUsername: (value: string) => void;
  server: string;
  onServer: (value: string) => void;
  activeModules: number;
  capeOn: boolean;
  moduleNames: string[];
  libraryCount: number;
  enabledMods: number;
  draftId: string;
  recentBuilds: BuildRecord[];
  buildCount: number;
  onLaunch: (username: string, server: string | null) => void;
  onGoMods: () => void;
  onGoModules: () => void;
  onGoBuilds: () => void;
}

export function PlayScreen({
  version,
  versions,
  onVersion,
  username,
  onUsername,
  server,
  onServer,
  activeModules,
  capeOn,
  moduleNames,
  libraryCount,
  enabledMods,
  draftId,
  recentBuilds,
  buildCount,
  onLaunch,
  onGoMods,
  onGoModules,
  onGoBuilds,
}: PlayScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [splashIndex, setSplashIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSplashIndex((index) => (index + 1) % SPLASH_LINES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const officialVersions = versions.filter((item) => !item.lab);
  const labVersions = versions.filter((item) => item.lab);
  const newestVersion = officialVersions[0] ?? versions[0];
  const oldestVersion = officialVersions[officialVersions.length - 1] ?? versions[versions.length - 1];

  const renderVersionRow = (item: EaglerVersion) => {
    const active = item.id === version.id;
    return (
      <div className={cx('version-row', active && 'is-active')} key={item.id}>
        <span className="version-rail">
          <i className="version-dot" />
        </span>
        <button
          type="button"
          className={cx('version-card', active && 'is-active')}
          onClick={() => onVersion(item.id)}
          aria-pressed={active}
        >
          <span className="version-top">
            <span className="version-num">{item.id}</span>
            <span className={cx('channel', item.channel.toLowerCase(), item.lab && 'lab')}>
              {item.lab ? 'COMMUNITY LAB' : item.channel}
            </span>
          </span>
          <span className="version-code">{item.codename}</span>
          <span className="version-meta">
            <span>{item.engine}</span>
            <i />
            <span>{item.release}</span>
            {item.pvn !== null && (
              <>
                <i />
                <span>PVN {item.pvn}</span>
              </>
            )}
          </span>
          <span className="version-size">{item.size}</span>
        </button>
      </div>
    );
  };

  const play = () => {
    const nameError = validateUsername(username);
    if (nameError) {
      setError(nameError);
      return;
    }
    const normalized = normalizeServer(server);
    if (normalized.error) {
      setError(normalized.error);
      return;
    }
    if (isJavaServer(normalized.url) && version.id !== '26.3') {
      setError('Java servers use the 26.3 Java client. Select 26.3 first.');
      return;
    }
    setError(null);
    onLaunch(username.trim(), normalized.url);
  };

  return (
    <section className="play-screen screen" style={{ '--accent': version.accent, '--accent-deep': version.accentDeep } as CSSProperties}>
      <aside className="panel versions" aria-label="Client versions">
        <div className="panel-head">
          <div>
            <span className="eyebrow eyebrow--tiny">CLIENT BUILDS</span>
            <h2 className="panel-title">Protocols</h2>
          </div>
          <span className="count-badge">{String(versions.length).padStart(2, '0')}</span>
        </div>

        <div
          className="range-bar"
          aria-label={`Supported official browser builds from ${oldestVersion.id} to ${newestVersion.id}`}
        >
          <span>{oldestVersion.id}</span>
          <span className="range-track">
            {[...officialVersions].reverse().map((item) => (
              <i
                key={item.id}
                className={cx('range-dot', item.id === version.id && 'is-on')}
              />
            ))}
          </span>
          <span>{newestVersion.id}</span>
        </div>

        <div className="version-list">
          {officialVersions.map(renderVersionRow)}
          {labVersions.length > 0 && (
            <div className="version-lab">
              <div className="version-lab-head">
                <span>COMMUNITY LAB</span>
                <span className="version-lab-tag">EXPERIMENTAL</span>
              </div>
              {labVersions.map(renderVersionRow)}
            </div>
          )}
        </div>

        <div className="version-notes">
          <span className="notes-label">BUILD NOTES</span>
          <p>{version.blurb}</p>
          <div className="notes-tags">
            {version.highlights.map((highlight) => (
              <span className="mini-tag" key={highlight}>
                {highlight}
              </span>
            ))}
          </div>
        </div>

        <p className="versions-foot">
          <Icon name="info" size={13} />
          <span>
            Official Eaglercraft stops are in the main rail; the community lab is kept separate.
            Everything is hosted locally and modified with the Lapis overlay. Community lab
            builds can be rough.
          </span>
        </p>
      </aside>

      <div className="hero">
        <div className="hero-copy">
          <div className="hero-topline">
            <span className="eyebrow">
              <i className="live-dot" />
              EAGLERCRAFT LAUNCHER · EST. 2026
            </span>
            <span className="hero-splash" key={splashIndex} aria-hidden="true">
              {SPLASH_LINES[splashIndex]}
            </span>
          </div>
          <h1>
            <span className="hero-line-one">LAPIS</span>
            <span className="hero-line-two">CLIENT</span>
          </h1>
          <p className="hero-sub">
            {officialVersions.length} official browser builds in one tab —{' '}
            {officialVersions.map((item) => item.id).join(', ')} — plus a community lab{' '}
            {labVersions[0]?.id ?? '1.21.11'} beta. Stack live in-game modules and presets,
            browse Modrinth or import .jar mods, and launch a client that feels like yours.
          </p>
          <div className="hero-badges">
            <span className="mini-chip">
              <Icon name="layers" size={12} /> {versions.length} hosted builds
            </span>
            <span className="mini-chip">
              <Icon name="sparkles" size={12} /> {MODULES.length} live modules
            </span>
            <span className="mini-chip">
              <Icon name="puzzle" size={12} /> Modrinth + .jar library
            </span>
            <span className="mini-chip">
              <Icon name="sliders" size={12} /> Click GUI on Right Shift
            </span>
          </div>
        </div>

        <div className="skin-stage">
          <div className="skin-card">
            <div className="skin-card-head">
              <span className="eyebrow eyebrow--tiny">YOUR SKIN</span>
              <span className="skin-preview-pill">
                <i /> {capeOn ? 'CAPE ON' : 'PREVIEW'}
              </span>
            </div>
            <SkinPreview name={username} capeOn={capeOn} />
            <div className="skin-card-foot">
              <span className="skin-ign">{username || 'LapisPlayer'}</span>
              <span className="skin-drag">DRAG TO TURN</span>
            </div>
          </div>
        </div>

        <div className="hero-foot">
          <span className="scene-hint">
            <i className="scene-hint-dot" />
            LAPIS MOUNTAIN · MOVE YOUR CURSOR
          </span>
          <span className="scene-build">
            <span>{version.id}</span>
            <i />
            <span>{version.engine}</span>
            <i />
            <span>{version.protocol}</span>
          </span>
        </div>
      </div>

      <aside className="panel launchpad" aria-label="Launchpad">
        <div className="panel-head">
          <div>
            <span className="eyebrow eyebrow--tiny">READY TO DROP IN</span>
            <h2 className="panel-title">Launchpad</h2>
          </div>
          <span className="ready-pill">
            <i /> LOCAL
          </span>
        </div>

        <div className="lp-version">
          <span className="lp-version-num">{version.id}</span>
          <span className="lp-version-info">
            <strong>
              {version.codename} · {version.lab ? 'Community lab' : version.channel}
            </strong>
            <span>Locally hosted · {version.engine}</span>
          </span>
        </div>

        <label className="field">
          <span className="field-label">
            PROFILE NAME
            <span className="field-aside">STORED LOCALLY</span>
          </span>
          <span className="field-input">
            <span className="field-avatar">
              <Avatar name={username} size={22} />
            </span>
            <input
              value={username}
              onChange={(event) => {
                onUsername(event.target.value.replace(/\s/g, ''));
                setError(null);
              }}
              maxLength={16}
              placeholder="LapisPlayer"
              spellCheck={false}
              autoComplete="off"
              aria-label="Profile name"
            />
          </span>
        </label>

        <label className="field">
          <span className="field-label">
            SERVER ADDRESS
            <span className="field-aside">OPTIONAL</span>
          </span>
          <span className={cx('field-input', error && 'has-error')}>
            <Icon name="globe" size={15} className="field-icon" />
            <input
              value={server}
              onChange={(event) => {
                onServer(event.target.value);
                setError(null);
              }}
              placeholder="donutsmp.net or wss://..."
              spellCheck={false}
              autoComplete="off"
              aria-label="Server address"
            />
          </span>
          <span className={cx('field-hint', error && 'is-error')}>
            {error ?? 'wss:// joins an Eaglercraft server. A plain host or java:// opens the Java client.'}
          </span>
        </label>

        <div className="java-presets" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
          <span className="field-label" style={{ width: '100%', margin: 0 }}>
            REAL JAVA SERVERS
            <span className="field-aside">26.3 JAVA</span>
          </span>
          {JAVA_PRESETS.map((preset) => (
            <button
              type="button"
              className="mini-chip"
              style={{ cursor: 'pointer' }}
              key={preset.host}
              onClick={() => {
                onVersion('26.3');
                onServer(`java://${preset.host}`);
                setError(null);
              }}
            >
              <Icon name="server" size={12} /> {preset.label}
            </button>
          ))}
        </div>
        <p className="field-hint" style={{ marginTop: 7 }}>
          Java servers need a paid Minecraft: Java Edition account. The Java client opens Wispcraft
          for sign-in; choose the server in Multiplayer after you sign in.
        </p>

        <div className="launch-summary">
          <div className="summary-row">
            <span className="summary-key">CLIENT</span>
            <span className="summary-val">
              {version.id} · {version.engine}
            </span>
          </div>
          <div className="summary-row">
            <span className="summary-key">PROTOCOL</span>
            <span className="summary-val">
              {version.protocol}
              {version.pvn ? ` · PVN ${version.pvn}` : ''}
            </span>
          </div>
          <div className="summary-row">
            <span className="summary-key">MODULES</span>
            <button type="button" className="summary-link" onClick={onGoModules}>
              {activeModules} active
              <Icon name="chevron-right" size={12} />
            </button>
          </div>
          <div className="module-peek">
            {moduleNames.slice(0, 3).map((name) => (
              <span key={name}>{name}</span>
            ))}
            {moduleNames.length > 3 && <span>+{moduleNames.length - 3}</span>}
            {moduleNames.length === 0 && <span>No modules yet</span>}
          </div>
          <div className="summary-row">
            <span className="summary-key">LIBRARY</span>
            <button type="button" className="summary-link" onClick={onGoMods}>
              {libraryCount} saved · {enabledMods} in profile
              <Icon name="chevron-right" size={12} />
            </button>
          </div>
        </div>

        <div className="recent-builds">
          <div className="recent-head">
            <span>RECENT BUILDS</span>
            <button type="button" onClick={onGoBuilds}>
              ALL {String(buildCount).padStart(2, '0')}
              <Icon name="chevron-right" size={11} />
            </button>
          </div>
          {recentBuilds.length === 0 ? (
            <p className="recent-empty">Composed builds will be saved here.</p>
          ) : (
            <div className="recent-list">
              {recentBuilds.slice(0, 2).map((build) => (
                <div className="recent-row" key={build.id}>
                  <span className="recent-id">{build.id}</span>
                  <span className="recent-version">{build.versionId}</span>
                  <span className="recent-meta">{build.modules.length} modules</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="button" className="btn-play" onClick={play}>
          <span className="play-label">
            <span className="play-title">Play {version.id}</span>
            <span className="play-sub">
              BUILD {draftId} · {activeModules} MODULES
            </span>
          </span>
          <span className="play-icon">
            <Icon name="play" size={17} />
          </span>
        </button>

        <p className="handoff">
          <Icon name="terminal" size={12} />
          <span>
            Boots the locally hosted, Lapis-modified client right here. Press Right Shift in game
            for the Click GUI. No redirects, no new tab.
          </span>
        </p>
      </aside>
    </section>
  );
}
