import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { DEFAULT_SKIN } from '../data/skin';
import type { SkinModelId } from '../data/skin';
import { SkinModel } from './SkinModel';
import { useStoredState } from '../lib/storage';
import { Icon } from './Icon';
import { cx } from '../lib/utils';
import '../skin-upload.css';

export function SkinPreview({ capeOn }: { name: string; capeOn: boolean }) {
  const [custom, setCustom] = useStoredState<string>('lapis.skin', '');
  const [storedModel, setModel] = useStoredState<SkinModelId>('lapis.skin.model', 'classic');
  const model: SkinModelId = storedModel === 'slim' ? 'slim' : 'classic';
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);

    if (!/image\/png/i.test(file.type) && !/\.png$/i.test(file.name)) {
      setError('Use a PNG file.');
      return;
    }
    if (file.size > 512 * 1024) {
      setError('That file is too large. Use a PNG under 512 KB.');
      return;
    }

    setBusy(true);
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (image.width !== 64 || image.height !== 64) {
        setBusy(false);
        setError('Skins must be 64 × 64 pixels.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setCustom(reader.result);
          setError(null);
        }
        setBusy(false);
      };
      reader.onerror = () => {
        setBusy(false);
        setError('Could not read that file.');
      };
      reader.readAsDataURL(file);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setBusy(false);
      setError('That file is not a valid image.');
    };
    image.src = objectUrl;
  };

  return (
    <div className="skin-preview">
      <SkinModel
        skin={custom || DEFAULT_SKIN}
        capeOn={capeOn}
        model={custom ? model : 'classic'}
      />

      <input
        ref={inputRef}
        type="file"
        accept="image/png,.png"
        className="skin-file"
        onChange={upload}
        aria-label="Upload a skin"
      />

      {custom && (
        <>
          <div className="skin-model" role="group" aria-label="Arm model">
            <span className="skin-model-label">ARM MODEL</span>
            <button
              type="button"
              className={cx('skin-model-option', model === 'classic' && 'is-active')}
              aria-pressed={model === 'classic'}
              onClick={() => setModel('classic')}
              title="4 pixel arms, like Steve"
            >
              CLASSIC
            </button>
            <button
              type="button"
              className={cx('skin-model-option', model === 'slim' && 'is-active')}
              aria-pressed={model === 'slim'}
              onClick={() => setModel('slim')}
              title="3 pixel arms, like Alex"
            >
              SLIM
            </button>
          </div>
          {model === 'classic' && <p className="skin-model-hint">Slim skin? Pick SLIM.</p>}
        </>
      )}

      <div className="skin-actions">
        <button
          type="button"
          className="skin-action"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          title="64 × 64 PNG. The skin is saved on this device."
        >
          <Icon name="plus" size={11} />
          {busy ? 'READING…' : custom ? 'CHANGE SKIN' : 'UPLOAD SKIN'}
        </button>
        {custom && (
          <button
            type="button"
            className="skin-action skin-action--ghost"
            onClick={() => {
              setCustom('');
              setError(null);
            }}
            title="Use the default Steve skin"
          >
            STEVE
          </button>
        )}
      </div>

      {error ? (
        <p className="skin-error" role="alert">
          {error}
        </p>
      ) : (
        <p className="skin-hint">LOCAL PREVIEW · 64 × 64 PNG</p>
      )}
    </div>
  );
}
