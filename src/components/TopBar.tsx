import { Avatar } from './Gem';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { VERSION_RANGE } from '../data/versions';
import type { TabId } from '../types';
import { cx } from '../lib/utils';

const TABS: Array<{ id: TabId; label: string; icon: 'play' | 'puzzle' | 'sliders' | 'package' }> = [
  { id: 'play', label: 'Play', icon: 'play' },
  { id: 'mods', label: 'Mods', icon: 'puzzle' },
  { id: 'modules', label: 'Modules', icon: 'sliders' },
  { id: 'builds', label: 'Builds', icon: 'package' },
];

export function TopBar({
  tab,
  onTab,
  username,
  modCount,
  moduleCount,
  buildCount,
}: {
  tab: TabId;
  onTab: (tab: TabId) => void;
  username: string;
  modCount: number;
  moduleCount: number;
  buildCount: number;
}) {
  const counts: Partial<Record<TabId, number>> = {
    mods: modCount,
    modules: moduleCount,
    builds: buildCount,
  };

  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={() => onTab('play')} aria-label="Lapis Client home">
        <span className="brand-mark">
          <Logo size={40} />
        </span>
        <span className="brand-text">
          <span className="brand-name">LAPIS CLIENT</span>
          <span className="brand-sub">EAGLER LAUNCHER</span>
        </span>
      </button>

      <nav className="main-nav" aria-label="Primary">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cx('nav-tab', tab === item.id && 'is-active')}
            onClick={() => onTab(item.id)}
            aria-label={item.label}
            aria-current={tab === item.id ? 'page' : undefined}
          >
            <Icon name={item.icon} size={15} />
            <span className="nav-label">{item.label}</span>
            {counts[item.id] !== undefined && counts[item.id]! > 0 && (
              <span className="nav-count">{counts[item.id]}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="topbar-right">
        <span className="range-chip" title="Official Eaglercraft builds available in Lapis">
          <span className="range-chip-dot" />
          {VERSION_RANGE}
        </span>
        <div className="account" title="Local launcher profile">
          <span className="account-avatar">
            <Avatar name={username} size={30} />
          </span>
          <span className="account-meta">
            <strong>{username || 'Player'}</strong>
            <small>LOCAL PROFILE</small>
          </span>
        </div>
      </div>
    </header>
  );
}
