import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  CATEGORY_COLORS,
  MODULES,
  MODULE_CATEGORIES,
  MODULE_PRESETS,
  OVERLAY_MODULE_IDS,
  type ModulePreset,
} from '../data/modules';
import { Icon } from '../components/Icon';
import { Toggle } from '../components/Toggle';
import { cx } from '../lib/utils';

export function ModulesScreen({
  modules,
  onToggle,
  onPreset,
  onReset,
}: {
  modules: Record<string, boolean>;
  onToggle: (id: string) => void;
  onPreset: (preset: ModulePreset) => void;
  onReset: () => void;
}) {
  const [category, setCategory] = useState<(typeof MODULE_CATEGORIES)[number]>('All');
  const active = useMemo(() => MODULES.filter((module) => modules[module.id]), [modules]);
  const visible = useMemo(
    () => (category === 'All' ? MODULES : MODULES.filter((module) => module.category === category)),
    [category],
  );
  const percent = Math.round((active.length / MODULES.length) * 100);
  const circumference = 2 * Math.PI * 30;

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const module of MODULES) result[module.category] = (result[module.category] ?? 0) + 1;
    return result;
  }, []);

  return (
    <section className="screen-scroll modules-screen">
      <div className="screen-inner">
        <header className="screen-head">
          <div>
            <span className="page-eyebrow">
              <Icon name="sliders" size={12} /> MODULE LOADOUT
            </span>
            <h1 className="page-title">
              Modules & <span className="outline-word">presets.</span>
            </h1>
            <p className="page-sub">
              Lapis modules travel with every build. HUD, Fullbright, Smooth Zoom and Chat
              Spammer are applied by the local overlay; the rest are stored in the profile for
              compatible ports.
            </p>
          </div>
          <div className="active-badge">
            <strong>{active.length}</strong>
            <span>
              ACTIVE OF {MODULES.length}
              <small>IN YOUR LOADOUT</small>
            </span>
          </div>
        </header>

        <div className="modules-body">
          <div className="modules-main">
            <div className="preset-strip">
              {MODULE_PRESETS.map((preset) => (
                <button
                  type="button"
                  className="preset-card"
                  key={preset.id}
                  onClick={() => onPreset(preset)}
                >
                  <span className="preset-top">
                    <span className="preset-name">{preset.name}</span>
                    <Icon name="arrow-right" size={13} />
                  </span>
                  <span className="preset-desc">{preset.description}</span>
                  <span className="preset-count">{preset.ids.length} modules</span>
                </button>
              ))}
            </div>

            <div className="cat-bar" role="tablist" aria-label="Module categories">
              {MODULE_CATEGORIES.map((item) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === item}
                  key={item}
                  className={cx('cat-pill', category === item && 'is-active')}
                  onClick={() => setCategory(item)}
                >
                  {item}
                  <span className="cat-count">
                    {item === 'All' ? MODULES.length : counts[item] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="module-grid">
              {visible.map((module) => {
                const on = Boolean(modules[module.id]);
                const overlay = OVERLAY_MODULE_IDS.includes(module.id);
                return (
                  <article
                    className={cx('module-card', on && 'is-on')}
                    key={module.id}
                    data-category={module.category}
                    style={{ '--cat': CATEGORY_COLORS[module.category] } as CSSProperties}
                  >
                    <div className="module-head">
                      <span className="module-icon">
                        <Icon name={module.icon} size={18} />
                      </span>
                      <div className="module-title">
                        <span className="module-name">
                          {module.name}
                          {module.badge && <span className="badge">{module.badge}</span>}
                        </span>
                        <span className="module-cat">
                          {module.category.toUpperCase()}
                          <span
                            className={cx(
                              'runtime-tag',
                              overlay && 'runtime-tag--overlay',
                            )}
                          >
                            {overlay ? 'OVERLAY' : 'PROFILE'}
                          </span>
                        </span>
                      </div>
                      <Toggle
                        checked={on}
                        onChange={() => onToggle(module.id)}
                        label={`${on ? 'Disable' : 'Enable'} ${module.name}`}
                      />
                    </div>
                    <p className="module-desc">{module.description}</p>
                  </article>
                );
              })}
            </div>
          </div>

          <aside className="panel module-aside">
            <div className="module-count">
              <span className="ring-wrap">
                <svg viewBox="0 0 72 72" className="ring" aria-hidden="true">
                  <circle className="ring-track" cx="36" cy="36" r="30" />
                  <circle
                    className="ring-bar"
                    cx="36"
                    cy="36"
                    r="30"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - (percent / 100) * circumference}
                  />
                </svg>
                <span className="ring-value">
                  {percent}
                  <small>%</small>
                </span>
              </span>
              <span className="module-count-copy">
                <strong>Active loadout</strong>
                <span>{active.length} of {MODULES.length} modules are in your build.</span>
              </span>
            </div>

            <div className="aside-divider" />

            <span className="eyebrow eyebrow--tiny">IN YOUR LOADOUT</span>
            <div className="active-list">
              {active.length === 0 ? (
                <p className="active-empty">Nothing on. Enable a module to start building.</p>
              ) : (
                active.map((module) => (
                  <div className="active-row" key={module.id}>
                    <span
                      className="active-dot"
                      style={{ background: CATEGORY_COLORS[module.category] }}
                    />
                    <span>{module.name}</span>
                    <small>{module.category}</small>
                  </div>
                ))
              )}
            </div>

            <button type="button" className="btn btn-ghost reset-btn" onClick={onReset}>
              <Icon name="refresh" size={13} /> Reset to default
            </button>
            <p className="aside-note">
              Four modules run in the Lapis overlay. The rest travel in your build profile;
              Eaglercraft mod support depends on the port.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
