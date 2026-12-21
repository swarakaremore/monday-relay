import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { ACCEPTED_TYPES, coverGeometry, validateImageFile } from './imageSpecs.js'

// Upload, preview, crop and save one image. Intentionally simple: pick a file, drag to reposition, zoom, save.
// `onSave(dataUrl)` returns { ok, error }. `onReset` (optional) puts the default back.
export default function ImageEditor({ spec, title, currentSrc, hasCustom, onSave, onReset, onClose, round = false }) {
  const [file, setFile] = useState(null)
  const [image, setImage] = useState(null) // { el, natural }
  const [error, setError] = useState('')
  const [state, setState] = useState('idle') // idle | loading | saving | saved
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [frame, setFrame] = useState({ w: 0, h: 0 })
  const frameRef = useRef(null)
  const drag = useRef(null)
  const input = useRef(null)

  useEffect(() => {
    const measure = () => frameRef.current && setFrame({ w: frameRef.current.clientWidth, h: frameRef.current.clientHeight })
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  useEffect(() => { const onKey = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])

  const choose = (f) => {
    const problem = validateImageFile(f)
    setError(problem)
    if (problem) return
    setState('loading'); setFile(f)
    const url = URL.createObjectURL(f)
    const el = new Image()
    el.onload = () => {
      setImage({ el, natural: { w: el.naturalWidth, h: el.naturalHeight }, url })
      setZoom(1); setOffset({ x: 0, y: 0 }); setState('idle')
      // centre the picture in the frame to start with
      const w = frameRef.current.clientWidth, h = frameRef.current.clientHeight
      const s = Math.max(w / el.naturalWidth, h / el.naturalHeight)
      setOffset({ x: (w - el.naturalWidth * s) / 2, y: (h - el.naturalHeight * s) / 2 })
    }
    el.onerror = () => { setError('That file couldn’t be read as an image.'); setState('idle'); setImage(null) }
    el.src = url
  }

  const geo = image ? coverGeometry({ natural: image.natural, frame, zoom, offset }) : null
  const onPointerDown = (e) => { if (!image) return; drag.current = { x: e.clientX, y: e.clientY, ox: geo.x, oy: geo.y }; e.currentTarget.setPointerCapture(e.pointerId) }
  const onPointerMove = (e) => { if (drag.current) setOffset({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }) }
  const onPointerUp = () => { drag.current = null }
  const changeZoom = (value) => {
    // zoom around the centre of the frame
    const next = Number(value)
    const cx = frame.w / 2, cy = frame.h / 2
    const ratio = next / zoom
    setOffset({ x: cx - (cx - geo.x) * ratio, y: cy - (cy - geo.y) * ratio })
    setZoom(next)
  }

  const save = async () => {
    if (!image) return
    setState('saving'); setError('')
    const canvas = document.createElement('canvas')
    canvas.width = spec.width; canvas.height = spec.height
    const k = spec.width / frame.w
    canvas.getContext('2d').drawImage(image.el, geo.x * k, geo.y * k, geo.w * k, geo.h * k)
    const result = await onSave(canvas.toDataURL('image/jpeg', 0.85))
    if (!result.ok) { setError(result.error || 'Couldn’t save.'); setState('idle'); return }
    setState('saved')
    setTimeout(onClose, 700)
  }
  const reset = async () => {
    setState('saving')
    const result = await onReset()
    if (!result.ok) { setError(result.error || 'Couldn’t reset.'); setState('idle'); return }
    setState('saved'); setTimeout(onClose, 700)
  }
  const busy = state === 'saving' || state === 'loading'

  return (
    <div className="imged__backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="imged" role="dialog" aria-modal="true" aria-label={title}>
        <header className="imged__head">
          <div><h2>{title}</h2><p className="muted">{spec.where}</p></div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>

        <div className={`imged__frame${round ? ' is-round' : ''}`} ref={frameRef} style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
          data-dragging={Boolean(image)}>
          {image
            ? <img src={image.url} alt="Preview" draggable="false" style={{ width: geo.w, height: geo.h, transform: `translate(${geo.x}px, ${geo.y}px)` }} />
            : currentSrc
              ? <img className="imged__current" src={currentSrc} alt={`Current ${spec.label.toLowerCase()}`} />
              : <div className="imged__empty"><Icon name="resources" size={22} /><span>No image yet</span></div>}
          {state === 'loading' && <div className="imged__overlay" role="status"><i className="spinner" aria-hidden="true" />Loading…</div>}
        </div>
        <p className="imged__hint">{image ? 'Drag to reposition. Use the slider to zoom.' : `Shown at ${spec.width} × ${spec.height}. JPG, PNG or WebP, up to 5 MB.`}</p>

        {image && (
          <label className="imged__zoom"><span>Zoom</span>
            <input type="range" min="1" max="3" step="0.02" value={zoom} onChange={(e) => changeZoom(e.target.value)} aria-label="Zoom" />
          </label>
        )}
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        {state === 'saved' && <p className="notice notice--ok" role="status">Saved.</p>}

        <footer className="imged__foot">
          <input ref={input} type="file" accept={ACCEPTED_TYPES.join(',')} hidden aria-label="Choose image" onChange={(e) => { choose(e.target.files[0]); e.target.value = '' }} />
          <button className="btn btn--ghost" onClick={() => input.current.click()} disabled={busy}>{image || currentSrc ? 'Choose a different image' : 'Choose image'}</button>
          {onReset && hasCustom && !image && <button className="btn btn--ghost" onClick={reset} disabled={busy}>Reset to default</button>}
          <span className="imged__spacer" />
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" onClick={save} disabled={!image || busy}>{state === 'saving' ? <><i className="spinner spinner--sm" aria-hidden="true" />Saving…</> : 'Save'}</button>
        </footer>
      </div>
    </div>
  )
}
