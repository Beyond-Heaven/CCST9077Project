const SVG_NS = "http://www.w3.org/2000/svg";
const CENTER = 260;
const RADIUS = 170;
const AZIMUTH = Math.PI / 6;
const ELEVATION = Math.PI / 9;

// Fixed orthographic camera. Positive z always points upward on screen.
export function project({ x, y, z }) {
  const horizontal = Math.cos(AZIMUTH) * x - Math.sin(AZIMUTH) * y;
  const up = -Math.sin(ELEVATION) * (Math.sin(AZIMUTH) * x + Math.cos(AZIMUTH) * y)
    + Math.cos(ELEVATION) * z;
  const depth = Math.cos(ELEVATION) * (Math.sin(AZIMUTH) * x + Math.cos(AZIMUTH) * y)
    + Math.sin(ELEVATION) * z;
  return { x: CENTER + RADIUS * horizontal, y: CENTER - RADIUS * up, depth };
}

export function createSphere(stage) {
  const select = (id) => stage.querySelector(`#${id}`);
  function append(parent, name, attributes) {
    const element = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    parent.append(element);
    return element;
  }

  function drawCircle(pointAt, className = "") {
    const paths = { front: "", rear: "" };
    for (let index = 0; index < 180; index++) {
      const start = project(pointAt(index * 2 * Math.PI / 180));
      const end = project(pointAt((index + 1) * 2 * Math.PI / 180));
      const side = (start.depth + end.depth) / 2 >= 0 ? "front" : "rear";
      paths[side] += `M${start.x.toFixed(3)},${start.y.toFixed(3)}L${end.x.toFixed(3)},${end.y.toFixed(3)}`;
    }
    for (const side of ["front", "rear"]) {
      append(select(`sphere-${side}`), "path", { d: paths[side], class: className });
    }
  }

  drawCircle((t) => ({ x: Math.cos(t), y: Math.sin(t), z: 0 }), "equator");
  for (const longitude of [0, Math.PI / 3, 2 * Math.PI / 3]) {
    drawCircle((t) => ({
      x: Math.cos(longitude) * Math.cos(t),
      y: Math.sin(longitude) * Math.cos(t),
      z: Math.sin(t),
    }));
  }
  for (const vector of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]) {
    const end = project(vector);
    append(select("sphere-axes"), "line", {
      x1: 2 * CENTER - end.x, y1: 2 * CENTER - end.y, x2: end.x, y2: end.y,
    });
  }
  for (const z of [-1, 1]) {
    const point = project({ x: 0, y: 0, z });
    append(select("sphere-poles"), "circle", { cx: point.x, cy: point.y, r: 3 });
  }

  return {
    render(bloch, description) {
      const point = project(bloch);
      const dx = point.x - CENTER;
      const dy = point.y - CENTER;
      const length = Math.hypot(dx, dy);
      const ux = length > 1e-8 ? dx / length : 0;
      const uy = length > 1e-8 ? dy / length : -1;
      const baseX = point.x - ux * 13;
      const baseY = point.y - uy * 13;
      const line = select("vector-line");
      line.setAttribute("x2", point.x);
      line.setAttribute("y2", point.y);
      line.setAttribute("stroke-dasharray", point.depth < -1e-10 ? "6 5" : "none");
      select("state-vector").setAttribute("opacity", point.depth < -1e-10 ? ".8" : "1");
      select("vector-head").setAttribute("points", `${point.x},${point.y} ${baseX - uy * 5},${baseY + ux * 5} ${baseX + uy * 5},${baseY - ux * 5}`);
      select("vector-halo").setAttribute("cx", point.x);
      select("vector-halo").setAttribute("cy", point.y);
      stage.setAttribute("aria-label", `Visualization. Top: G-clef, treble voice. Bottom: F-clef, bass voice. ${description}`);
    },
  };
}
