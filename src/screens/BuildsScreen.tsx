import type { CSSProperties } from 'react';
import type { BuildRecord, EaglerVersion, ToastTone } from '../types';
import { manifestFilename, manifestFor } from '../lib/build';
import { Icon } from '../components/Icon';
import { formatDate, downloadJson } from '../lib/utils';

export function BuildsScreen({
  builds,
  versions,
  activeModules,
  libraryCount,
  onDelete,
  onGoPlay,
  onLaunchBuild,
  onToast,
}: {
  builds: BuildRecord[];
  versions: EaglerVersion[];
  activeModules: number;
  libraryCount: number;
  onDelete: (id: string) => void;
  onGoPlay: () => void;
  onLaunchBuild: (build: BuildRecord) => void;
  onToast: (text: string, tone: ToastTone) => void;
}) {
  const versionOf = (id: string) =>
    versions.find((version) => version.id === id) ?? versions[0];

  const exportBuild = (build: BuildRecord) => {
    const version = versionOf(build.versionId);
    downloadJson(manifestFilename(build, version), manifestFor(build, version));
    onToast(`${build.id} manifest exported`, 'success');
  };

  return (
    <section className="screen-scroll builds-screen">
      <div className="screen-inner">
        <header className="screen-head">
          <div>
            <span className="page-eyebrow">
              <Icon name="package" size={12} /> SAVED CLIENT BUILDS
            </span>
            <h1 className="page-title">
              Snapshots of <span className="outline-word">your setup.</span>
            </h1>
            <p className="page-sub">
              Every launch composes a build from one Eaglercraft version, your active modules and
              the mods and jars in your library. Clients boot right here — no redirects — and the
              manifest is yours to export.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onGoPlay}>
            <Icon name="plus" size={14} /> New build
          </button>
        </header>

        <div className="stats-grid">
          <div className="stat">
            <span className="stat-value">{String(builds.length).padStart(2, '0')}</span>
            <span className="stat-label">SAVED BUILDS</span>
          </div>
          <div className="stat">
            <span className="stat-value">{versions.filter((item) => !item.lab).length}</span>
            <span className="stat-label">OFFICIAL VERSIONS</span>
          </div>
          <div className="stat">
            <span className="stat-value">{activeModules}</span>
            <span className="stat-label">MODULES ACTIVE</span>
          </div>
          <div className="stat">
            <span className="stat-value">{libraryCount}</span>
            <span className="stat-label">MODS IN LIBRARY</span>
          </div>
        </div>

        {builds.length === 0 ? (
          <div className="empty">
            <span className="empty-mark">
              <Icon name="box" size={32} />
            </span>
            <h2>No builds yet</h2>
            <p>
              Pick a version, set your modules and hit play. The first build will appear here with
              its in-page launch and a downloadable manifest.
            </p>
            <button type="button" className="btn btn-primary" onClick={onGoPlay}>
              <Icon name="play" size={14} /> Open the launcher
            </button>
          </div>
        ) : (
          <div className="builds-panel">
            <div className="builds-head">
              <span>BUILD</span>
              <span>CLIENT</span>
              <span>CREATED</span>
              <span>CONTENTS</span>
              <span className="builds-head-actions">ACTIONS</span>
            </div>
            {builds.map((build) => {
              const version = versionOf(build.versionId);
              return (
                <div className="build-row" key={build.id}>
                  <div>
                    <span className="build-id">{build.id}</span>
                    <span className="build-sub">{build.username}</span>
                  </div>
                  <div>
                    <span
                      className="build-version"
                      style={{ '--accent': version.accent } as CSSProperties}
                    >
                      {version.id}
                    </span>
                    <span className="build-sub">
                      {version.engine}
                      {build.server ? ' · server' : ' · singleplayer'}
                    </span>
                  </div>
                  <div className="build-created">{formatDate(build.createdAt)}</div>
                  <div className="build-counts">
                    <span>
                      <Icon name="sliders" size={11} /> {build.modules.length}
                    </span>
                    <span>
                      <Icon name="puzzle" size={11} /> {build.mods.length}
                    </span>
                  </div>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onLaunchBuild(build)}
                      aria-label={`Play ${build.id} in Lapis`}
                      title="Play in Lapis"
                    >
                      <Icon name="play" size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => exportBuild(build)}
                      aria-label={`Export ${build.id} manifest`}
                      title="Export manifest"
                    >
                      <Icon name="download" size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => onDelete(build.id)}
                      aria-label={`Delete ${build.id}`}
                      title="Delete build"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
