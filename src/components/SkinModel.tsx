import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { SKIN_FACES } from '../data/skin';
import type { SkinFace, SkinPart } from '../data/skin';
import { cx } from '../lib/utils';

type PartProps = {
  part: SkinPart;
  name: 'head' | 'body' | 'arm' | 'leg';
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
};

function Part({ part, name, x, y, w, h, d }: PartProps) {
  const coords = SKIN_FACES[part];
  const face = (key: SkinFace) => {
    const [tx, ty] = coords[key];
    return {
      backgroundImage: 'var(--skin)',
      backgroundSize: 'calc(var(--u) * 64) calc(var(--u) * 64)',
      backgroundPosition: `calc(var(--u) * ${-tx}) calc(var(--u) * ${-ty})`,
      imageRendering: 'pixelated',
      boxShadow: 'none',
    } as CSSProperties;
  };

  return (
    <div
      className={cx('skin-part', `skin-part--${name}`)}
      style={
        {
          '--w': w,
          '--h': h,
          '--d': d,
          left: `calc(var(--u) * ${x})`,
          top: `calc(var(--u) * ${y})`,
        } as CSSProperties
      }
    >
      <i className="skin-face skin-face--z skin-face--front" style={face('front')} />
      <i className="skin-face skin-face--z skin-face--back" style={face('back')} />
      <i className="skin-face skin-face--x skin-face--right" style={face('right')} />
      <i className="skin-face skin-face--x skin-face--left" style={face('left')} />
      <i className="skin-face skin-face--y skin-face--top" style={face('top')} />
      <i className="skin-face skin-face--y skin-face--bottom" style={face('bottom')} />
    </div>
  );
}

const VIEWS = [
  { label: 'FRONT', angle: 0 },
  { label: 'SIDE', angle: -90 },
  { label: 'BACK', angle: 180 },
];

export function SkinModel({ skin, capeOn }: { skin: string; capeOn: boolean }) {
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
    <>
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
                '--skin': `url(${skin})`,
              } as CSSProperties
            }
          >
            <Part part="head" name="head" x={4} y={0} w={8} h={8} d={8} />
            <Part part="body" name="body" x={4} y={8} w={8} h={12} d={4} />
            <Part part="armR" name="arm" x={0} y={8} w={4} h={12} d={4} />
            <Part part="armL" name="arm" x={12} y={8} w={4} h={12} d={4} />
            <Part part="legR" name="leg" x={4} y={20} w={4} h={12} d={4} />
            <Part part="legL" name="leg" x={8} y={20} w={4} h={12} d={4} />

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
    </>
  );
}
