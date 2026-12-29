const shapes = {
  sound: '<path d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  settings:
    '<path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.7"/><circle cx="14.5" cy="17" r="2.7"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 6v15M6 9l3 1M6 13l3 1M15 10l3-1M15 14l3-1"/>',
  home: '<path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
  heart: '<path d="M12 21 3 12C-1 5 7 1 12 7c5-6 13-2 9 5z"/>',
  boot: '<path d="M2 7h6M3 11h3M1 15h4M11 5h6v6l5 4v4H8v-4l3-4zM10 15h4"/>',
  play: '<path fill="currentColor" d="m7 4 13 8-13 8z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  leaf: '<path d="M6 18C-2 5 15 7 21 2q3 21-15 16ZM3 21l12-11"/>',
  dash: '<path d="m3 6 6 6-6 6m8-12 7 6-7 6"/>',
  map: '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/>',
  full: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  refresh: '<path d="M20 10a8 8 0 1 0-1 7m1-13v6h-6"/>',
  star: '<path fill="currentColor" d="m12 2 3.6 6.5 6.4 3.5-6.4 3.5L12 22l-3.5-6.5L2 12l6.5-3.5Z"/>',
  flask: '<path d="M8 2h8m-6 1v6l-7 10q-1 3 3 3h12q4 0 3-3L14 9V3M7 14h10"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3q-1 1-1 2m0 3v.3"/>',
  save: '<path d="M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6"/>',
}
export function icon(name, size = 22) {
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    shapes[name] +
    '</svg>'
  )
}
