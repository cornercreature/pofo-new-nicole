import { useId, useRef, useState, type PointerEvent } from 'react';
import { isVideoMedia, type ProjectMediaData } from '../src/data/projects';

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

export function CropFocus<T extends ProjectMediaData>({ image, aspectRatio, label, onChange, onAspectRatioChange }: {
  image: T;
  aspectRatio?: number;
  label: string;
  onChange: (image: T) => void;
  onAspectRatioChange?: (aspectRatio: number) => void;
}) {
  const hintId = useId();
  const photo = useRef<HTMLImageElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLButtonElement>(null);
  const [naturalRatio, setNaturalRatio] = useState(1);
  const ratio = aspectRatio ?? naturalRatio;
  const resize = useRef<{ pointerId: number; y: number; width: number; height: number } | null>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number; focusX: number; focusY: number; overflowX: number; overflowY: number } | null>(null);
  const [focusX, focusY] = (image.objectPosition || '50% 50%').split(' ').map(parseFloat);
  function setFocus(x: number, y: number) {
    onChange({ ...image, objectPosition: `${clamp(x)}% ${clamp(y)}%` });
  }
  function start(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || event.currentTarget.matches(':disabled')) return;
    const img = clip.current || photo.current;
    if (!img) return;
    const naturalWidth = img instanceof HTMLVideoElement ? img.videoWidth : img.naturalWidth;
    const naturalHeight = img instanceof HTMLVideoElement ? img.videoHeight : img.naturalHeight;
    if (!naturalWidth || !naturalHeight) return;
    const { width, height } = img.getBoundingClientRect();
    const scale = Math.max(width / naturalWidth, height / naturalHeight);
    drag.current = {
      pointerId: event.pointerId, x: event.clientX, y: event.clientY, focusX, focusY,
      overflowX: Math.max(0, naturalWidth * scale - width),
      overflowY: Math.max(0, naturalHeight * scale - height),
    };
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const origin = drag.current;
    if (!origin || origin.pointerId !== event.pointerId || event.currentTarget.matches(':disabled')) return;
    // object-position moves the image across its overflow, not the crop window's size.
    setFocus(
      origin.overflowX > 0.5 ? origin.focusX - (event.clientX - origin.x) / origin.overflowX * 100 : origin.focusX,
      origin.overflowY > 0.5 ? origin.focusY - (event.clientY - origin.y) / origin.overflowY * 100 : origin.focusY,
    );
  }
  function stop(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function setHeight(width: number, height: number) {
    const next = width / Math.max(width / 8, Math.min(width * 8, height));
    onAspectRatioChange?.(Math.round(next * 10_000) / 10_000);
  }
  function stopResize(event: PointerEvent<HTMLButtonElement>) {
    if (resize.current?.pointerId !== event.pointerId) return;
    resize.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  return <div className="crop-focus">
    <div className="crop-focus-heading"><span>Crop focus</span><button type="button" onClick={() => setFocus(50, 50)}>Center</button></div>
    <button ref={preview} type="button" className="crop-focus-preview" style={{ aspectRatio: ratio }} aria-label={`Crop focus for ${label}`} aria-describedby={hintId}
      onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 10 : 1;
        const offset = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (!offset) return;
        event.preventDefault();
        setFocus(focusX + offset[0], focusY + offset[1]);
      }}>
      {isVideoMedia(image)
        ? <video ref={clip} className="media-thumb" src={image.src} muted autoPlay loop playsInline preload="metadata" aria-hidden="true" onLoadedMetadata={(event) => setNaturalRatio(event.currentTarget.videoWidth / event.currentTarget.videoHeight)} style={{ objectPosition: image.objectPosition || '50% 50%' }} />
        : <img ref={photo} className="media-thumb" src={image.src} alt="" draggable={false} onLoad={(event) => setNaturalRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)} style={{ objectPosition: image.objectPosition || '50% 50%' }} />}
    </button>
    {onAspectRatioChange && <button type="button" className="crop-height-handle" aria-label={`Crop height for ${label}`} aria-describedby={hintId}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary || event.currentTarget.matches(':disabled')) return;
        const bounds = preview.current?.getBoundingClientRect();
        if (!bounds?.width || !bounds.height) return;
        resize.current = { pointerId: event.pointerId, y: event.clientY, width: bounds.width, height: bounds.height };
        event.preventDefault(); event.stopPropagation();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const origin = resize.current;
        if (origin?.pointerId === event.pointerId && !event.currentTarget.matches(':disabled')) setHeight(origin.width, origin.height + event.clientY - origin.y);
      }}
      onPointerUp={stopResize} onPointerCancel={stopResize} onLostPointerCapture={() => { resize.current = null; }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        setHeight(100, 100 / ratio + (event.key === 'ArrowDown' ? 1 : -1) * (event.shiftKey ? 10 : 1));
      }}>↕ Drag to change crop height</button>}
    <p id={hintId} className="field-note">Drag the {isVideoMedia(image) ? 'video' : 'image'} to reposition the crop. Arrow keys adjust focus; Shift moves faster. Focus: {focusX}% / {focusY}%.</p>
    {onAspectRatioChange && <p className="field-note">Drag the bottom edge to change height while keeping the width fixed. On the height handle, use ↑/↓ to resize. Original proportions resets the crop height.</p>}
  </div>;
}
