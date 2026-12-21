// Where each kind of image appears, and the shape it is cropped to. One place so the editor, the previews and
// the validation always agree.
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_BYTES = 5 * 1024 * 1024

export const imageSpecs = {
  workspaceCover: { label: 'Workspace cover', where: 'Top of your club’s Home page, visible to members and leads.', width: 1600, height: 500 },
  eventCover: { label: 'Event cover', where: 'The event’s own page, and the card in event listings.', width: 1280, height: 720 },
  eventThumb: { label: 'Carousel thumbnail', where: 'The featured carousel on the public Events page. Optional: without one, the event cover is used.', width: 1280, height: 560 },
  logo: { label: 'Club logo', where: 'Next to the club name in the sidebar and on the Home page.', width: 256, height: 256 },
}

export function validateImageFile(file) {
  if (!file) return 'Choose an image.'
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Use a JPG, PNG or WebP image.'
  if (file.size > MAX_BYTES) return `That file is ${(file.size / 1048576).toFixed(1)} MB. The limit is 5 MB.`
  return ''
}

// Crop maths, kept free of the DOM so it can be tested. The image covers the frame at zoom 1 and can be dragged
// and zoomed, but never moved so far that an edge of the frame is left empty.
export function coverGeometry({ natural, frame, zoom, offset }) {
  const scale = Math.max(frame.w / natural.w, frame.h / natural.h) * zoom
  const w = natural.w * scale
  const h = natural.h * scale
  const x = Math.min(0, Math.max(frame.w - w, offset.x))
  const y = Math.min(0, Math.max(frame.h - h, offset.y))
  return { w, h, x, y }
}

// Which image is shown where. Uploads are layered over the event's default picture.
export const eventCoverSrc = (e) => e.coverUpload || e.cover
export const eventThumbSrc = (e) => e.thumbUpload || e.coverUpload || e.cover
