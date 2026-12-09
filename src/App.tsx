import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { BuildRecord, LibraryMod, TabId, ToastMessage, ToastTone } from './types';
import { DEFAULT_VERSION_ID, VERSIONS, getVersion } from './data/versions';
import { DEFAULT_MODULE_STATE, MODULES, type ModulePreset } from './data/modules';
import { useStoredState } from './lib/storage';
import { buildIdFor, launchUrlForBuild, makeBuildRecord, normalizeServer } from './lib/build';
import type { ModrinthHit } from './lib/modrinth';
import { hitToLibrary } from './lib/modrinth';
import type { ImportedJar } from './lib/jar';
import { deleteJarFile, putJarFile } from './lib/jarStore';
import { MountainScene } from './components/MountainScene';
import { TopBar } from './components/TopBar';
import { LaunchModal } from './components/LaunchModal';
import { ClientWindow } from './components/ClientWindow';
import { PlayScreen } from './screens/PlayScreen';
import { ModsScreen } from './screens/ModsScreen';
import { ModulesScreen } from './screens/ModulesScreen';
import { BuildsScreen } from './screens/BuildsScreen';
import { Icon } from './components/Icon';
import { cx } from './lib/utils';

export function App() {
  const [tab, setTab] = useState<TabId>('play');
  const [versionId, setVersionId] = useStoredState<string>('lapis.version', DEFAULT_VERSION_ID);
  const [username, setUsername] = useStoredState<string>('lapis.username', 'LapisPlayer');
  const [server, setServer] = useStoredState<string>('lapis.server', '');
  const [modules, setModules] = useStoredState<Record<string, boolean>>(
    'lapis.modules',
    DEFAULT_MODULE_STATE,
  );
  const [library, setLibrary] = useStoredState<LibraryMod[]>('lapis.library', []);
  const [builds, setBuilds] = useStoredState<BuildRecord[]>('lapis.builds', []);
  const [launchBuild, setLaunchBuild] = useState<BuildRecord | null>(null);
  const [activeClient, setActiveClient] = useState<{ build: BuildRecord; launchUrl: string } | null>(
    null,
  );
  const [jarStateReady, setJarStateReady] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);
  const toastTimers = useRef<number[]>([]);

  const version = getVersion(versionId);

  const activeModules = useMemo(() => MODULES.filter((module) => Boolean(modules[module.id])), [modules]);
  const enabledMods = useMemo(() => library.filter((mod) => mod.enabled), [library]);
  const launchServer = useMemo(() => normalizeServer(server).url, [server]);
  const draftId = useMemo(
    () =>
      buildIdFor(
        version,
        activeModules.map((module) => module.id),
        enabledMods.map((mod) => mod.projectId),
        launchServer,
      ),
    [version, activeModules, enabledMods, launchServer],
  );

  const pushToast = useCallback((text: string, tone: ToastTone = 'info') => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((current) => [...current.slice(-2), { id, text, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3800);
    toastTimers.current.push(timer);
  }, []);

  useEffect(() => {
    return () => {
      toastTimers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  // The in-game Click GUI writes to the same local key; keep the launcher in sync.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'lapis.modules' || !event.newValue) return;
      try {
        const next = JSON.parse(event.newValue) as Record<string, boolean>;
        if (next && typeof next === 'object') setModules((current) => ({ ...current, ...next }));
      } catch {
        /* ignore malformed values from other tabs */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [setModules]);

  // The in-game Click GUI reads the imported jars from this small summary.
  const jarMods = useMemo(() => library.filter((mod) => mod.source === 'jar'), [library]);

  const mergeJarStates = useCallback(
    (states: Map<string, boolean>) => {
      setLibrary((current) => {
        let changed = false;
        const updated = current.map((mod) => {
          if (mod.source !== 'jar') return mod;
          const enabled = states.get(mod.projectId);
          if (enabled === undefined || enabled === mod.enabled) return mod;
          changed = true;
          return { ...mod, enabled };
        });
        return changed ? updated : current;
      });
    },
    [setLibrary],
  );

  // A game-only session can toggle jars while this launcher is not mounted.
  // Merge that summary once before the launcher publishes its own version.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('lapis.jars');
      if (raw) {
        const next = JSON.parse(raw) as Array<{ id?: string; enabled?: boolean }>;
        if (Array.isArray(next)) {
          mergeJarStates(
            new Map(
              next
                .filter((item) => typeof item.id === 'string')
                .map((item) => [item.id as string, Boolean(item.enabled)]),
            ),
          );
        }
      }
    } catch {
      /* ignore malformed values from the game tab */
    }
    setJarStateReady(true);
  }, [mergeJarStates]);

  useEffect(() => {
    if (!jarStateReady) return;
    const summary = jarMods.map((mod) => ({
      id: mod.projectId,
      name: mod.title,
      version: mod.modVersion ?? '',
      loader: mod.loader ?? '',
      enabled: mod.enabled,
    }));
    try {
      window.localStorage.setItem('lapis.jars', JSON.stringify(summary));
    } catch {
      /* quota or privacy mode; the launcher still works in memory */
    }
  }, [jarMods, jarStateReady]);

  // Toggles made in the Click GUI come back through the shared storage key.
  useEffect(() => {
    const onJarStorage = (event: StorageEvent) => {
      if (event.key !== 'lapis.jars' || !event.newValue) return;
      try {
        const next = JSON.parse(event.newValue) as Array<{ id?: string; enabled?: boolean }>;
        if (!Array.isArray(next)) return;
        mergeJarStates(
          new Map(
            next
              .filter((item) => typeof item.id === 'string')
              .map((item) => [item.id as string, Boolean(item.enabled)]),
          ),
        );
      } catch {
        /* ignore malformed values from the game tab */
      }
    };
    window.addEventListener('storage', onJarStorage);
    return () => window.removeEventListener('storage', onJarStorage);
  }, [mergeJarStates]);

  useEffect(() => {
    const overlayOpen = Boolean(launchBuild || activeClient);
    const targets = document.querySelectorAll<HTMLElement>('.topbar, .stage, .statusbar');
    targets.forEach((element) => {
      if (overlayOpen) element.setAttribute('inert', '');
      else element.removeAttribute('inert');
    });
  }, [launchBuild, activeClient]);

  const toggleModule = (id: string) => {
    setModules((current) => ({ ...current, [id]: !current[id] }));
  };

  const applyPreset = (preset: ModulePreset) => {
    const next: Record<string, boolean> = {};
    for (const module of MODULES) next[module.id] = preset.ids.includes(module.id);
    setModules(next);
    pushToast(`${preset.name} loadout applied`, 'success');
  };

  const resetModules = () => {
    setModules({ ...DEFAULT_MODULE_STATE });
    pushToast('Modules reset to default', 'info');
  };

  const addMod = (hit: ModrinthHit) => {
    setLibrary((current) => {
      if (current.some((mod) => mod.projectId === hit.project_id)) return current;
      return [hitToLibrary(hit), ...current];
    });
    pushToast(`${hit.title} added to your library`, 'success');
  };

  const removeMod = (projectId: string) => {
    const found = library.find((mod) => mod.projectId === projectId);
    setLibrary((current) => current.filter((mod) => mod.projectId !== projectId));
    if (found?.source === 'jar') {
      void deleteJarFile(projectId).catch(() => {
        /* the metadata is gone even if the stored file could not be removed */
      });
    }
    if (found) pushToast(`${found.title} removed`, 'info');
  };

  const addJarMod = useCallback(
    async (jar: ImportedJar) => {
      await putJarFile(jar.id, jar.blob);
      setLibrary((current) => {
        const existing = current.find((mod) => mod.projectId === jar.mod.projectId);
        if (!existing) return [jar.mod, ...current];
        return current.map((mod) =>
          mod.projectId === jar.mod.projectId
            ? { ...jar.mod, enabled: existing.enabled, addedAt: existing.addedAt }
            : mod,
        );
      });
    },
    [setLibrary],
  );

  const toggleLibraryMod = (projectId: string) => {
    setLibrary((current) =>
      current.map((mod) =>
        mod.projectId === projectId ? { ...mod, enabled: !mod.enabled } : mod,
      ),
    );
  };

  const launch = (name: string, serverUrl: string | null) => {
    const record = makeBuildRecord({
      version,
      username: name,
      server: serverUrl,
      modules: activeModules,
      mods: enabledMods,
    });
    setBuilds((current) => [record, ...current.filter((build) => build.id !== record.id)].slice(0, 24));
    setLaunchBuild(record);
    pushToast(`${record.id} composed on ${version.id}`, 'success');
  };

  const deleteBuild = (id: string) => {
    setBuilds((current) => current.filter((build) => build.id !== id));
    pushToast(`${id} deleted`, 'info');
  };

  const openClient = (record: BuildRecord) => {
    setActiveClient({
      build: record,
      launchUrl: launchUrlForBuild(record, getVersion(record.versionId)),
    });
    setLaunchBuild(null);
  };

  const enterClient = () => {
    if (launchBuild) openClient(launchBuild);
  };

  return (
    <div
      className="app"
      style={
        {
          '--accent': version.accent,
          '--accent-deep': version.accentDeep,
          '--accent-ink': version.accentInk ?? '#ffffff',
        } as CSSProperties
      }
    >
      {!activeClient && (
        <div className={cx('scene-shell', tab !== 'play' && 'is-dim')}>
          <MountainScene accent={version.accent} />
        </div>
      )}
      <div className="scene-shade" aria-hidden="true" />
      <div className="app-grain" aria-hidden="true" />

      <TopBar
        tab={tab}
        onTab={setTab}
        username={username}
        modCount={library.length}
        moduleCount={activeModules.length}
        buildCount={builds.length}
      />

      <main className="stage">
        {tab === 'play' && (
          <PlayScreen
            version={version}
            versions={VERSIONS}
            onVersion={setVersionId}
            username={username}
            onUsername={setUsername}
            server={server}
            onServer={setServer}
            activeModules={activeModules.length}
            capeOn={Boolean(modules['lapis-cape'])}
            moduleNames={activeModules.map((module) => module.name)}
            libraryCount={library.length}
            enabledMods={enabledMods.length}
            draftId={draftId}
            recentBuilds={builds.slice(0, 2)}
            buildCount={builds.length}
            onLaunch={launch}
            onGoMods={() => setTab('mods')}
            onGoModules={() => setTab('modules')}
            onGoBuilds={() => setTab('builds')}
          />
        )}

        {tab === 'mods' && (
          <ModsScreen
            version={version}
            library={library}
            onAdd={addMod}
            onAddJar={addJarMod}
            onRemove={removeMod}
            onToggle={toggleLibraryMod}
            onToast={pushToast}
          />
        )}

        {tab === 'modules' && (
          <ModulesScreen
            modules={modules}
            onToggle={toggleModule}
            onPreset={applyPreset}
            onReset={resetModules}
          />
        )}

        {tab === 'builds' && (
          <BuildsScreen
            builds={builds}
            versions={VERSIONS}
            activeModules={activeModules.length}
            libraryCount={library.length}
            onDelete={deleteBuild}
            onGoPlay={() => setTab('play')}
            onLaunchBuild={openClient}
            onToast={pushToast}
          />
        )}
      </main>

      <footer className="statusbar">
        <span className="status-left">
          <i className="status-dot" /> LAPIS RUNTIME 1.0.0
        </span>
        <span className="status-center">
          LOCAL MODIFIED BUILDS · SOURCE:{' '}
          <a href="https://eaglercraft.com/downloads" target="_blank" rel="noreferrer">
            OFFICIAL EAGLERCRAFT OFFLINE CLIENTS
          </a>{' '}
          · MODS VIA{' '}
          <a href="https://modrinth.com" target="_blank" rel="noreferrer">
            MODRINTH
          </a>
        </span>
        <span className="status-right">
          <Icon name="layers" size={10} /> SMOOTH SCENE · {version.engine}
        </span>
      </footer>

      {launchBuild && (
        <LaunchModal
          build={launchBuild}
          version={getVersion(launchBuild.versionId)}
          onClose={() => setLaunchBuild(null)}
          onEnter={enterClient}
        />
      )}

      {activeClient && (
        <ClientWindow
          build={activeClient.build}
          version={getVersion(activeClient.build.versionId)}
          launchUrl={activeClient.launchUrl}
          onClose={() => setActiveClient(null)}
        />
      )}

      <div className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div className={cx('toast', `toast--${toast.tone}`)} key={toast.id}>
            <span className="toast-dot" />
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
