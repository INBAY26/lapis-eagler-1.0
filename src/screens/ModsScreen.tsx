import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, DragEvent, FormEvent } from 'react';
import type { EaglerVersion, LibraryMod, ToastTone } from '../types';
import type { ModrinthHit, ModSort } from '../lib/modrinth';
import { searchModrinth } from '../lib/modrinth';
import type { ImportedJar } from '../lib/jar';
import { importJar } from '../lib/jar';
import { getJarFile } from '../lib/jarStore';
import { VERSIONS } from '../data/versions';
import { Icon } from '../components/Icon';
import { Toggle } from '../components/Toggle';
import { cx, downloadBlob, formatBytes, formatCount } from '../lib/utils';

const PAGE_SIZE = 9;

const SORTS: Array<{ value: ModSort; label: string }> = [
  { value: 'downloads', label: 'Downloads' },
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest' },
  { value: 'updated', label: 'Updated' },
  { value: 'follows', label: 'Followers' },
];

const LOADERS = ['any', 'fabric', 'forge', 'neoforge', 'quilt'];

type LibraryFilter = 'all' | 'modrinth' | 'jar';

function ModIcon({ hit }: { hit: ModrinthHit }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [hit.icon_url]);
  if (!hit.icon_url || broken) {
    return (
      <span className="mod-icon mod-icon--fallback">
        {hit.title.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      className="mod-icon"
      src={hit.icon_url}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}

export function ModsScreen({
  version,
  library,
  onAdd,
  onAddJar,
  onRemove,
  onToggle,
  onToast,
}: {
  version: EaglerVersion;
  library: LibraryMod[];
  onAdd: (hit: ModrinthHit) => void;
  onAddJar: (jar: ImportedJar) => Promise<void>;
  onRemove: (projectId: string) => void;
  onToggle: (projectId: string) => void;
  onToast: (text: string, tone?: ToastTone) => void;
}) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [gameVersion, setGameVersion] = useState(version.minecraft);
  const [loader, setLoader] = useState<string>(version.defaultLoader);
  const [sort, setSort] = useState<ModSort>('downloads');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [hits, setHits] = useState<ModrinthHit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [importing, setImporting] = useState(0);
  const [importError, setImportError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const requestRef = useRef(0);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const dragDepth = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(input.trim()), 380);
    return () => window.clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query, gameVersion, loader, sort]);

  useEffect(() => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    searchModrinth({
      query,
      gameVersion,
      loader,
      sort,
      limit,
      signal: controller.signal,
    })
      .then((response) => {
        if (requestRef.current !== requestId) return;
        setHits(response.hits);
        setTotal(response.total_hits);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        if (requestRef.current !== requestId) return;
        setError(reason instanceof Error ? reason.message : 'Modrinth did not answer.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [query, gameVersion, loader, sort, limit, retry]);

  const installedIds = useMemo(() => new Set(library.map((mod) => mod.projectId)), [library]);
  const jarCount = useMemo(() => library.filter((mod) => mod.source === 'jar').length, [library]);
  const enabledCount = library.filter((mod) => mod.enabled).length;

  const visibleLibrary = useMemo(
    () =>
      library.filter((mod) => {
        if (filter === 'all') return true;
        if (filter === 'jar') return mod.source === 'jar';
        return mod.source !== 'jar';
      }),
    [library, filter],
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setQuery(input.trim());
    setRetry((value) => value + 1);
  };

  const resetFilters = () => {
    setGameVersion(version.minecraft);
    setLoader(version.defaultLoader);
    setSort('downloads');
  };

  const importFiles = async (files: File[]) => {
    const jars = files.filter((file) => /\.jar$/i.test(file.name));
    const skipped = files.length - jars.length;
    setImportError(null);

    if (jars.length === 0) {
      setImportError('Drop a .jar file. Other file types are not supported.');
      onToast('Choose a .jar mod file.', 'error');
      return;
    }
    if (skipped > 0) {
      setImportError(`Skipped ${skipped} file${skipped === 1 ? '' : 's'} that ${skipped === 1 ? 'is' : 'are'} not a .jar.`);
    }

    setImporting((value) => value + jars.length);
    setFilter('jar');
    const knownFingerprints = new Set(
      library.map((mod) => mod.sha256).filter((value): value is string => Boolean(value)),
    );
    const knownIds = new Set(
      library.filter((mod) => mod.source === 'jar').map((mod) => mod.projectId),
    );

    for (const file of jars) {
      try {
        const imported = await importJar(file);
        if (knownFingerprints.has(imported.fingerprint)) {
          onToast(`${imported.metadata.title} is already in your library.`, 'info');
          continue;
        }
        const replaced = knownIds.has(imported.mod.projectId);
        await onAddJar(imported);
        knownFingerprints.add(imported.fingerprint);
        knownIds.add(imported.mod.projectId);
        onToast(
          `${imported.metadata.title}${imported.metadata.version ? ` ${imported.metadata.version}` : ''} ${
            replaced ? 'updated' : 'imported'
          }`,
          'success',
        );
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : 'Could not read that jar.';
        setImportError(`${file.name}: ${message}`);
        onToast(`${file.name}: ${message}`, 'error');
      } finally {
        setImporting((value) => Math.max(0, value - 1));
      }
    }
  };

  const hasFiles = (event: DragEvent<HTMLElement>) =>
    Array.from(event.dataTransfer.types).includes('Files');

  const onDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };

  const onDragOver = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const onDragLeave = () => {
    // dragleave can carry an empty types list, so do not gate it on hasFiles.
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0) void importFiles(files);
  };

  const saveJar = async (mod: LibraryMod) => {
    try {
      const blob = await getJarFile(mod.projectId);
      if (!blob) {
        onToast(`${mod.title} is no longer stored in this browser.`, 'error');
        return;
      }
      downloadBlob(mod.fileName ?? `${mod.slug}.jar`, blob);
    } catch {
      onToast(`${mod.title} could not be read from local storage.`, 'error');
    }
  };

  const libraryEmptyCopy =
    filter === 'jar'
      ? 'Drop a .jar in the import strip, or use Browse .jar, and it lands here.'
      : filter === 'modrinth'
        ? 'Add anything from the Modrinth results and it lands here, ready for your next build profile.'
        : 'Search Modrinth or import your own .jar file. Both types land here, ready for your next build profile.';

  return (
    <section
      className="screen-scroll mods-screen"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="screen-inner">
        <header className="screen-head">
          <div>
            <span className="page-eyebrow">
              <span className="modrinth-dot" /> MOD LIBRARY · MODRINTH + JAR
            </span>
            <h1 className="page-title">
              Build your <span className="outline-word">library.</span>
            </h1>
            <p className="page-sub">
              Search live Modrinth data or import your own .jar files. Lapis reads jar metadata on
              this device and keeps the file here — nothing is uploaded. Java jars are catalogued
              in your build; the browser client cannot run Java bytecode.
            </p>
          </div>
          <div className="head-badge">
            <span className="head-badge-dot" />
            <span>
              LOCAL JAR IMPORT
              <small>READ ON THIS DEVICE · NO UPLOAD</small>
            </span>
          </div>
        </header>

        <div className={cx('jar-import', importing > 0 && 'is-busy')}>
          <span className="jar-import-icon">
            <Icon name="package" size={20} />
          </span>
          <div className="jar-import-copy">
            <span className="jar-import-title">IMPORT YOUR OWN .JAR MODS</span>
            <p>
              Drop Fabric, Forge, NeoForge or Quilt jars here, or browse for them. Lapis reads the
              mod name, version, loader and icon, then keeps the jar in this browser.
            </p>
          </div>
          <span className="jar-import-count">{String(jarCount).padStart(2, '0')} LOCAL</span>
          <button
            type="button"
            className="btn btn-ghost jar-import-btn"
            onClick={() => fileRef.current?.click()}
            disabled={importing > 0}
          >
            {importing > 0 ? <span className="spinner spinner--tiny" /> : <Icon name="plus" size={14} />}
            {importing > 0 ? `Reading ${importing} jar${importing === 1 ? '' : 's'}…` : 'Browse .jar'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".jar,application/java-archive"
            multiple
            hidden
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (files.length > 0) void importFiles(files);
            }}
          />
        </div>

        {importError && (
          <div className="jar-import-error" role="status">
            <Icon name="alert" size={13} />
            <span>{importError}</span>
            <button type="button" onClick={() => setImportError(null)} aria-label="Dismiss import message">
              <Icon name="x" size={12} />
            </button>
          </div>
        )}

        <form className="search-row" onSubmit={submit}>
          <span className="search-box">
            <Icon name="search" size={17} />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search mods — sodium, create, xaero's..."
              aria-label="Search Modrinth mods"
              spellCheck={false}
            />
            {input && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setInput('');
                  setQuery('');
                }}
                aria-label="Clear search"
              >
                <Icon name="x" size={14} />
              </button>
            )}
            <span className="search-kbd">MODRINTH</span>
          </span>
          <button type="submit" className="btn btn-primary search-submit">
            Search
            <Icon name="arrow-right" size={15} />
          </button>
        </form>

        <div className="mods-toolbar">
          <label className="select-wrap">
            <span className="select-label">SORT</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as ModSort)}>
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={12} className="select-chevron" />
          </label>

          <label className="select-wrap">
            <span className="select-label">VERSION</span>
            <select value={gameVersion} onChange={(event) => setGameVersion(event.target.value)}>
              <option value="any">Any version</option>
              {VERSIONS.map((item) => (
                <option key={item.id} value={item.minecraft}>
                  {item.minecraft}
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={12} className="select-chevron" />
          </label>

          <label className="select-wrap">
            <span className="select-label">LOADER</span>
            <select value={loader} onChange={(event) => setLoader(event.target.value)}>
              {LOADERS.map((option) => (
                <option key={option} value={option}>
                  {option === 'any' ? 'Any loader' : option[0].toUpperCase() + option.slice(1)}
                </option>
              ))}
            </select>
            <Icon name="chevron-down" size={12} className="select-chevron" />
          </label>

          <button type="button" className="sync-chip" onClick={resetFilters}>
            <span className="sync-dot" />
            MATCH CLIENT {version.id}
          </button>
        </div>

        <div className="mods-body">
          <div className="results">
            <div className="results-head">
              <span>
                {query ? `RESULTS FOR “${query.toUpperCase()}”` : 'POPULAR RIGHT NOW'}
              </span>
              <span className="results-count">
                {loading ? 'FETCHING…' : `${formatCount(total)} PROJECTS`}
              </span>
            </div>

            {error ? (
              <div className="fetch-state">
                <span className="fetch-icon">
                  <Icon name="alert" size={22} />
                </span>
                <h3>Modrinth did not answer</h3>
                <p>{error}. Check your connection, then try again. You can still import .jar files.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  <Icon name="refresh" size={14} /> Retry
                </button>
              </div>
            ) : loading && hits.length === 0 ? (
              <div className="results-grid">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div className="mod-card skeleton-card" key={index}>
                    <div className="skeleton skeleton-line skeleton-line--title" />
                    <div className="skeleton skeleton-line" />
                    <div className="skeleton skeleton-line skeleton-line--short" />
                  </div>
                ))}
              </div>
            ) : hits.length === 0 ? (
              <div className="fetch-state">
                <span className="fetch-icon">
                  <Icon name="search" size={22} />
                </span>
                <h3>No mods in that slice</h3>
                <p>Try another search, loader or version. “Any version” opens the whole catalog.</p>
                <button type="button" className="btn btn-ghost" onClick={resetFilters}>
                  Match client again
                </button>
              </div>
            ) : (
              <>
                <div className="results-grid">
                  {hits.map((hit) => {
                    const added = installedIds.has(hit.project_id);
                    return (
                      <article className="mod-card" key={hit.project_id}>
                        <span
                          className="mod-glow"
                          style={{
                            '--mod-color': `#${(hit.color ?? 0x3d63ff).toString(16).padStart(6, '0')}`,
                          } as CSSProperties}
                        />
                        <div className="mod-top">
                          <ModIcon hit={hit} />
                          <div className="mod-title-wrap">
                            <a
                              className="mod-title"
                              href={`https://modrinth.com/mod/${hit.slug}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {hit.title}
                            </a>
                            <span className="mod-author">by {hit.author}</span>
                          </div>
                          <button
                            type="button"
                            className={cx('mod-add', added && 'is-added')}
                            onClick={() => (added ? onRemove(hit.project_id) : onAdd(hit))}
                            aria-label={added ? `Remove ${hit.title} from library` : `Add ${hit.title} to library`}
                            title={added ? 'Remove from library' : 'Add to library'}
                          >
                            <Icon name={added ? 'check' : 'plus'} size={15} />
                          </button>
                        </div>
                        <p className="mod-desc">{hit.description}</p>
                        <div className="mod-foot">
                          <span className="mod-tags">
                            {hit.categories.slice(0, 2).map((category) => (
                              <span className="mod-tag" key={category}>
                                {category}
                              </span>
                            ))}
                          </span>
                          <span className="downloads">
                            <Icon name="download" size={11} />
                            {formatCount(hit.downloads)}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {hits.length < total && (
                  <button
                    type="button"
                    className="load-more"
                    onClick={() => setLimit((value) => value + PAGE_SIZE)}
                    disabled={loading}
                  >
                    {loading ? <span className="spinner" /> : <Icon name="plus" size={14} />}
                    {loading ? 'Pulling more mods…' : `Load ${PAGE_SIZE} more`}
                  </button>
                )}
              </>
            )}
          </div>

          <aside className="panel library" aria-label="Your mod library">
            <div className="library-head">
              <div>
                <span className="eyebrow eyebrow--tiny">LIBRARY OF MODS</span>
                <h2 className="panel-title">
                  Your stack <span className="count-badge count-badge--sm">{library.length}</span>
                </h2>
              </div>
              <span className="library-enabled">{enabledCount} IN PROFILE</span>
            </div>

            <div className="lib-filters" role="tablist" aria-label="Library filter">
              {(
                [
                  { id: 'all', label: 'ALL', count: library.length },
                  { id: 'modrinth', label: 'MODRINTH', count: library.length - jarCount },
                  { id: 'jar', label: 'JARS', count: jarCount },
                ] as Array<{ id: LibraryFilter; label: string; count: number }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.id}
                  className={cx('lib-filter', filter === item.id && 'is-active')}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                  <b>{item.count}</b>
                </button>
              ))}
            </div>

            {visibleLibrary.length === 0 ? (
              <div className="library-empty">
                <span className="library-empty-icon">
                  <Icon name={filter === 'jar' ? 'package' : 'puzzle'} size={22} />
                </span>
                <strong>{filter === 'jar' ? 'No jars yet' : filter === 'modrinth' ? 'No Modrinth picks yet' : 'No mods yet'}</strong>
                <p>{libraryEmptyCopy}</p>
                {filter === 'jar' && (
                  <button
                    type="button"
                    className="btn btn-ghost library-empty-btn"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Icon name="plus" size={13} /> Browse .jar
                  </button>
                )}
              </div>
            ) : (
              <div className="library-list">
                {visibleLibrary.map((mod) => {
                  const isJar = mod.source === 'jar';
                  const detail = isJar
                    ? [
                        mod.loader,
                        mod.modVersion,
                        mod.gameVersions?.[0],
                        formatBytes(mod.fileSize ?? 0),
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : `${mod.author} · ${formatCount(mod.downloads)} downloads`;
                  return (
                    <div
                      className={cx('lib-item', !mod.enabled && 'is-off', isJar && 'is-jar')}
                      key={mod.projectId}
                    >
                      {mod.iconUrl ? (
                        <img className="lib-icon" src={mod.iconUrl} alt="" loading="lazy" />
                      ) : (
                        <span className="lib-icon lib-icon--fallback">
                          {mod.title.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="lib-info">
                        <span className="lib-heading">
                          {isJar ? (
                            <span className="lib-title" title={mod.fileName}>
                              {mod.title}
                            </span>
                          ) : (
                            <a
                              className="lib-title"
                              href={`https://modrinth.com/mod/${mod.slug}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {mod.title}
                            </a>
                          )}
                          {isJar && <span className="lib-tag">JAR</span>}
                        </span>
                        <span className="lib-author" title={isJar ? mod.fileName : undefined}>
                          {detail}
                        </span>
                      </div>
                      <div className="lib-actions">
                        {isJar && (
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => void saveJar(mod)}
                            aria-label={`Save ${mod.title} jar`}
                            title="Save .jar"
                          >
                            <Icon name="download" size={13} />
                          </button>
                        )}
                        <Toggle
                          checked={mod.enabled}
                          onChange={() => onToggle(mod.projectId)}
                          label={mod.enabled ? `Exclude ${mod.title} from profile` : `Include ${mod.title} in profile`}
                          small
                        />
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => onRemove(mod.projectId)}
                          aria-label={`Remove ${mod.title} from library`}
                          title="Remove from library"
                        >
                          <Icon name="x" size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="library-foot">
              <Icon name="info" size={12} />
              <span>
                Jar files stay in this browser and are never uploaded. The browser client lists
                them in the Click GUI, but cannot run Java jars. Modrinth entries are build
                metadata.
              </span>
            </div>
          </aside>
        </div>
      </div>

      {dragging && (
        <div className="jar-drop" aria-hidden="true">
          <span className="jar-drop-mark">
            <Icon name="package" size={30} />
          </span>
          <strong>DROP .JAR FILES</strong>
          <p>Lapis reads them here. Nothing is uploaded.</p>
        </div>
      )}
    </section>
  );
}
