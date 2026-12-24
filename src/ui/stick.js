// Rysunek gestu: koło gałki, ścieżka ze strzałką i podgląd na żywo.
export function gestureSvg(points, size = 54) {
  if (!points) return ''; const P = points.map(([x, y]) => [30 + x * 21, 30 - y * 21]), a = P.at(-2), b = P.at(-1), t = Math.atan2(b[1] - a[1], b[0] - a[0]), h = (q) => `${(b[0] - 8 * Math.cos(t + q)).toFixed(1)} ${(b[1] - 8 * Math.sin(t + q)).toFixed(1)}`;
  return `<svg class="gest" viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true"><circle cx="30" cy="30" r="26"/><path d="M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}M${h(0.5)}L${b.map((v) => v.toFixed(1)).join(' ')}L${h(-0.5)}"/><circle class="from" cx="${P[0][0].toFixed(1)}" cy="${P[0][1].toFixed(1)}" r="4.5"/></svg>`;
}
