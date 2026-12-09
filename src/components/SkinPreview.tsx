import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { skinPaletteFor } from './Gem';
import { cx } from '../lib/utils';

type PartProps = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  color: string;
  sides?: string;
  top?: string;
  back?: string;
  hair?: string;
  className?: string;
  children?: ReactNode;
};

function Part({
  name,
  x,
  y,
  w,
  h,
  d,
  color,
  sides,
  top,
  back,
  hair,
  className,
  children,
}: PartProps) {
  const style = {
    '--w': w,
    '--h': h,
    '--d': d,
    '--c': color,
    '--c-side': sides ?? color,
    '--c-top': top ?? color,
    '--c-back': back ?? sides ?? color,
    '--hair': hair ?? color,
    left: `calc(var(--u) * ${x})`,
    top: `calc(var(--u) * ${y})`,
  } as CSSProperties;

  return (
    <div className={cx('skin-part', `skin-part--${name}`, className)} style={style}>
      <i className="skin-face skin-face--z skin-face--front" aria-hidden="true">
        {children}
      </i>
      <i className="skin-face skin-face--z skin-face--back" aria-hidden="true" />
      <i className="skin-face skin-face--x skin-face--right" aria-hidden="true" />
      <i className="skin-face skin-face--x skin-face--left" aria-hidden="true" />
      <i className="skin-face skin-face--y skin-face--top" aria-hidden="true" />
      <i className="skin-face skin-face--y skin-face--bottom" aria-hidden="true" />
    </div>
  );
}

const VIEWS = [
  { label: 'FRONT', angle: 0 },
  { label: 'SIDE', angle: -90 },
  { label: 'BACK', angle: 180 },
];

export function SkinPreview({ name, capeOn }: { name: string; capeOn: boolean }) {
  const palette = skinPaletteFor(name);
  const [rotation, setRotation] = useState(-24);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startRotation: number } | null>(null);
  const normalized = ((rotation % 360) + 360) % 360;
  const activeView =
    VIEWS.find((view) => Math.abs(normalized - (((view.angle % 360) + 360) % 360)) < 2)?.label ?? null;

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startRotation: rotation };
    setDragging(true);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setRotation(dragRef.current.startRotation + (event.clientX - dragRef.current.startX) * 0.55);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  return (
    <div className="skin-preview">
      <div
        className={cx('skin-stage3d', dragging && 'is-dragging')}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        aria-label="Player skin preview. Drag to turn."
      >
        <span className="skin-glow" aria-hidden="true" />
        <span className="skin-shadow" aria-hidden="true" />
        <div className="skin-bob">
          <div
            className={cx('skin-turn', dragging && 'is-dragging')}
            style={
              {
                '--rot': `${rotation}deg`,
                '--hair': palette.hair,
              } as CSSProperties
            }
          >
            <Part name="head" x={4} y={0} w={8} h={8} d={8} color={palette.skin} hair={palette.hair}>
              <span className="skin-bangs" />
              <span className="skin-eye skin-eye--left" style={{ background: palette.eye }} />
              <span className="skin-eye skin-eye--right" style={{ background: palette.eye }} />
              <span className="skin-mouth" style={{ background: palette.hoodDark }} />
            </Part>

            <Part
              name="body"
              x={4}
              y={8}
              w={8}
              h={12}
              d={4}
              color={palette.hood}
              sides={palette.hoodDark}
              top={palette.hood}
            >
              <span className="skin-zip" />
              <span className="skin-gem" />
            </Part>

            <Part
              name="arm"
              x={0}
              y={8}
              w={4}
              h={12}
              d={4}
              color={palette.hood}
              sides={palette.hoodDark}
              top={palette.hood}
            >
              <span className="skin-cuff" style={{ background: palette.skin }} />
            </Part>
            <Part
              name="arm"
              x={12}
              y={8}
              w={4}
              h={12}
              d={4}
              color={palette.hood}
              sides={palette.hoodDark}
              top={palette.hood}
            >
              <span className="skin-cuff" style={{ background: palette.skin }} />
            </Part>

            <Part
              name="leg"
              x={4}
              y={20}
              w={4}
              h={12}
              d={4}
              color={palette.pants}
              sides={palette.shoe}
              top={palette.pants}
            />
            <Part
              name="leg"
              x={8}
              y={20}
              w={4}
              h={12}
              d={4}
              color={palette.pants}
              sides={palette.shoe}
              top={palette.pants}
            />

            {capeOn && <span className="skin-cape" aria-hidden="true" />}
          </div>
        </div>
      </div>

      <div className="skin-views" role="group" aria-label="Skin view">
        {VIEWS.map((view) => (
          <button
            type="button"
            key={view.label}
            className={cx('skin-view', activeView === view.label && 'is-active')}
            aria-pressed={activeView === view.label}
            onClick={() => setRotation(view.angle)}
          >
            {view.label}
          </button>
        ))}
      </div>
    </div>
  );
}
