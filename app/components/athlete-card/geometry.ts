import { type BufferGeometry, ExtrudeGeometry, Path, Shape, ShapeGeometry } from 'three';

/** Builds a rounded rectangle centred on the origin into a Shape or Path. */
const traceRoundedRect = <T extends Path>(
  target: T,
  width: number,
  height: number,
  radius: number
) => {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  target.moveTo(x + r, y);
  target.lineTo(x + width - r, y);
  target.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  target.lineTo(x + width, y + height - r);
  target.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  target.lineTo(x + r, y + height);
  target.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  target.lineTo(x, y + r);
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return target;
};

const roundedRect = (width: number, height: number, radius: number) =>
  traceRoundedRect(new Shape(), width, height, radius);

/**
 * Three gives shape geometry UVs in shape units. Remap them to 0–1 across the
 * given box so a texture spans the face exactly.
 */
const planarUVs = (geometry: BufferGeometry, width: number, height: number) => {
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < position.count; index += 1) {
    uv.setXY(index, position.getX(index) / width + 0.5, position.getY(index) / height + 0.5);
  }
  uv.needsUpdate = true;
  return geometry;
};

/** A flat rounded-rectangle face with 0–1 UVs (card faces, label insert). */
export const roundedFace = (width: number, height: number, radius: number) =>
  planarUVs(new ShapeGeometry(roundedRect(width, height, radius), 12), width, height);

/** A square-edged rounded slab of the given depth, centred on z = 0 (the card stock). */
export const roundedBlock = (width: number, height: number, radius: number, depth: number) => {
  const geometry = new ExtrudeGeometry(roundedRect(width, height, radius), {
    depth,
    bevelEnabled: false,
    curveSegments: 12,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
};

/**
 * A rounded block whose every edge is bevelled by `bevel`, centred on z = 0 —
 * the acrylic case. The outer footprint stays `width` × `height` × `depth`.
 */
export const bevelledBlock = (
  width: number,
  height: number,
  radius: number,
  depth: number,
  bevel: number
) => {
  const geometry = new ExtrudeGeometry(
    roundedRect(width - bevel * 2, height - bevel * 2, Math.max(radius - bevel, 0.01)),
    {
      depth: depth - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 16,
    }
  );
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return planarUVs(geometry, width, height);
};

/**
 * A rounded-rectangle frame `band` wide and `depth` deep, centred on z = 0:
 * the weld seam around the case and the rims of its inner wells.
 */
export const roundedFrame = (
  width: number,
  height: number,
  radius: number,
  band: number,
  depth: number
) => {
  const shape = roundedRect(width, height, radius);
  shape.holes.push(
    traceRoundedRect(new Path(), width - band * 2, height - band * 2, Math.max(radius - band, 0.01))
  );
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
};
