// A narrow fill follows each actual straight observation segment. Splitting a
// sloped segment keeps the vertical fade close to its line at every x value.
export function appendChartBand(parent, segments, create, prefix, depth = 20) {
  const defs = create('defs', {});
  const band = create('g', { class: 'chart-line-band', 'aria-hidden': 'true' });
  let index = 0;
  for (const [segmentIndex, [from, to]] of segments.entries()) {
    const steps = Math.max(1, Math.ceil(Math.abs(to.x - from.x) / 24), Math.ceil(Math.abs(to.y - from.y) / 2));
    for (let step = 0; step < steps; step++) {
      const a = step / steps, b = (step + 1) / steps;
      const x1 = from.x + (to.x - from.x) * a, y1 = from.y + (to.y - from.y) * a;
      const x2 = from.x + (to.x - from.x) * b, y2 = from.y + (to.y - from.y) * b;
      const id = `${prefix}-${index++}`;
      const gradient = create('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: x1.toFixed(2), x2: x1.toFixed(2), y1: ((y1 + y2) / 2).toFixed(2), y2: ((y1 + y2) / 2 + depth).toFixed(2) });
      for (const [offset, opacity] of [['0%', '.12'], ['25%', '.065'], ['60%', '.018'], ['100%', '0']]) gradient.append(create('stop', { offset, 'stop-color': 'currentColor', 'stop-opacity': opacity }));
      defs.append(gradient);
      const lowerStart = y1 + (segmentIndex === 0 && step === 0 ? 0 : depth);
      const lowerEnd = y2 + (segmentIndex === segments.length - 1 && step === steps - 1 ? 0 : depth);
      band.append(create('path', { d: `M${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)} L${x2.toFixed(2)},${lowerEnd.toFixed(2)} L${x1.toFixed(2)},${lowerStart.toFixed(2)} Z`, fill: `url(#${id})`, stroke: 'none' }));
    }
  }
  parent.prepend(defs, band);
  return { defs, band };
}
