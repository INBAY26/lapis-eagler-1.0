import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { SKIN_FACES, SLIM_SKIN_FACES } from '../data/skin';
import { SKIN_LAYER2_FACES, SLIM_LAYER2_FACES } from '../data/skin-layers';
import type { SkinFace, SkinModelId } from '../data/skin';
import { cx } from '../lib/utils';

type Faces = Record<SkinFace, [number, number]>;

type PartProps = {
  name: 'head' | 'body' | 'arm' | 'leg';
  faces: Faces;
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  overlay?: boolean;
};

function Part({ name, faces, x, y, w, h, d, overlay = false }: PartProps) {
  const face = (key: SkinFace) => {
    const [tx, ty] = faces[key];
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
      className={cx('skin-part', `skin-part--${name}`, overlay && 'skin-part--layer2')}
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

export function SkinModel({
  skin,
  capeOn,
  model,
}: {
  skin: string;
  capeOn: boolean;
  model: SkinModelId;
}) {
  const [rotation, setRotation] = useState(-24);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startRotation: number } | null>(null);
  const normalized = ((rotation % 360) + 360) % 360;
  const activeView =
    VIEWS.find((view) => Math.abs(normalized - (((view.angle % 360) + 360) % 360)) < 2)?.label ?? null;

  const slim = model === 'slim';
  const faces = slim ? SLIM_SKIN_FACES : SKIN_FACES;
  const layer2 = slim ? SLIM_LAYER2_FACES : SKIN_LAYER2_FACES;
  const armWidth = slim ? 3 : 4;
  const rightArmX = slim ? 1 : 0;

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
            <Part name="head" faces={faces.head} x={4} y={0} w={8} h={8} d={8} />
            <Part name="body" faces={faces.body} x={4} y={8} w={8} h={12} d={4} />
            <Part name="arm" faces={faces.armR} x={rightArmX} y={8} w={armWidth} h={12} d={4} />
            <Part name="arm" faces={faces.armL} x={12} y={8} w={armWidth} h={12} d={4} />
            <Part name="leg" faces={faces.legR} x={4} y={20} w={4} h={12} d={4} />
            <Part name="leg" faces={faces.legL} x={8} y={20} w={4} h={12} d={4} />

            <Part name="head" faces={layer2.head} x={3.5} y={-0.5} w={9} h={9} d={9} overlay />
            <Part name="body" faces={layer2.body} x={3.5} y={7.5} w={9} h={13} d={5} overlay />
            <Part name="arm" faces={layer2.armR} x={rightArmX - 0.5} y={7.5} w={armWidth + 1} h={13} d={5} overlay />
            <Part name="arm" faces={layer2.armL} x={11.5} y={7.5} w={armWidth + 1} h={13} d={5} overlay />
            <Part name="leg" faces={layer2.legR} x={3.5} y={19.5} w={5} h={13} d={5} overlay />
            <Part name="leg" faces={layer2.legL} x={7.5} y={19.5} w={5} h={13} d={5} overlay />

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
