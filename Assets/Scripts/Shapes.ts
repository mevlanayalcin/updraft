const LAYOUT = [
  {name: "position", components: 3},
  {name: "normal", components: 3},
  {name: "texture0", components: 2}
];
function builder(): MeshBuilder {
  const mb = new MeshBuilder(LAYOUT);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  return mb;
}

function finish(mb: MeshBuilder): RenderMesh {
  mb.updateMesh();
  return mb.getMesh();
}

/** Upright quad facing +z. anchorY 0 puts the origin on its bottom edge, 0.5 in its centre. */
export function card(width: number, height: number, anchorY = 0.5): RenderMesh {
  const mb = builder();
  const x = width / 2,
    y0 = -height * anchorY,
    y1 = height * (1 - anchorY);
  mb.appendVerticesInterleaved([-x, y0, 0, 0, 0, 1, 0, 0, x, y0, 0, 0, 0, 1, 1, 0, x, y1, 0, 0, 0, 1, 1, 1, -x, y1, 0, 0, 0, 1, 0, 1]);
  mb.appendIndices([0, 1, 2, 0, 2, 3]);
  return finish(mb);
}

/**
 * A card pushed into relief. heights holds one number per point of a square grid, row by row from the bottom left, and lifts
 * that point towards you. u0, v0 and span pick the picture out of its sheet.
 */
export function relief(width: number, height: number, floor: number, heights: number[], u0: number, v0: number, span: number): RenderMesh {
  const mb = builder(),
    n = Math.round(Math.sqrt(heights.length)),
    verts: number[] = [],
    idx: number[] = [];
  heights.forEach((z, i) => {
    const col = i % n,
      row = Math.floor(i / n),
      u = col / (n - 1),
      v = row / (n - 1);
    verts.push((u - 0.5) * width, v * height - floor, z, 0, 0, 1, u0 + u * span, v0 + v * span);
    if (col < n - 1 && row < n - 1) idx.push(i, i + 1, i + n + 1, i, i + n + 1, i + n);
  });
  mb.appendVerticesInterleaved(verts);
  mb.appendIndices(idx);
  return finish(mb);
}

/** Horizontal quad facing up. */
export function mat(width: number, depth: number): RenderMesh {
  const mb = builder();
  const x = width / 2,
    z = depth / 2;
  mb.appendVerticesInterleaved([-x, 0, z, 0, 1, 0, 0, 0, x, 0, z, 0, 1, 0, 1, 0, x, 0, -z, 0, 1, 0, 1, 1, -x, 0, -z, 0, 1, 0, 0, 1]);
  mb.appendIndices([0, 1, 2, 0, 2, 3]);
  return finish(mb);
}

/** A hoop, or part of one, with a flat and an upright band, so it keeps its thickness from any height. u crosses the band, v runs around. */
export function hoop(radius: number, width: number, segments = 128, from = 0, to = Math.PI * 2): RenderMesh {
  const mb = builder();
  const verts: number[] = [],
    idx: number[] = [],
    h = width / 2;
  for (const upright of [0, 1]) {
    const first = upright * 2 * (segments + 1),
      r0 = radius - h * (1 - upright),
      r1 = radius + h * (1 - upright),
      y = h * upright;
    for (let i = 0; i <= segments; i++) {
      const a = from + (i / segments) * (to - from),
        s = Math.sin(a),
        c = Math.cos(a),
        k = first + 2 * i;
      verts.push(s * r0, -y, c * r0, 0, 1, 0, 0, i / segments, s * r1, y, c * r1, 0, 1, 0, 1, i / segments);
      if (i < segments) idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  mb.appendVerticesInterleaved(verts);
  mb.appendIndices(idx);
  return finish(mb);
}

/** A fixed pool of quads in one mesh, rewritten every frame. One draw call however many are visible. */
export class QuadPool {
  readonly mesh: RenderMesh;
  private mb = builder();

  constructor(readonly count: number) {
    const idx: number[] = [];
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 4; k++) this.mb.appendVerticesInterleaved([0, 0, 0, 0, 0, 1, k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0]);
      idx.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
    }
    this.mb.appendIndices(idx);
    this.mesh = finish(this.mb);
  }

  /** o is one corner origin at the quad's centre-bottom; right and up are full edge vectors. */
  set(i: number, o: vec3, right: vec3, up: vec3, u0 = 0, v0 = 0, u1 = 1, v1 = 1): void {
    const hx = right.x / 2,
      hy = right.y / 2,
      hz = right.z / 2;
    this.put(4 * i, o.x - hx, o.y - hy, o.z - hz, u0, v0);
    this.put(4 * i + 1, o.x + hx, o.y + hy, o.z + hz, u1, v0);
    this.put(4 * i + 2, o.x + hx + up.x, o.y + hy + up.y, o.z + hz + up.z, u1, v1);
    this.put(4 * i + 3, o.x - hx + up.x, o.y - hy + up.y, o.z - hz + up.z, u0, v1);
  }

  hide(i: number): void {
    for (let k = 0; k < 4; k++) this.put(4 * i + k, 0, 0, 0, 0, 0);
  }

  flush(): void {
    this.mb.updateMesh();
  }

  private put(v: number, x: number, y: number, z: number, u: number, t: number): void {
    this.mb.setVertexInterleaved(v, [x, y, z, 0, 0, 1, u, t]);
  }
}
