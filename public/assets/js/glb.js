// Trình nạp GLB tối giản (không texture/animation): trả về { tênNode: {geo, mat} }
export async function loadGLB(T, url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  const jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const bin = buf.slice(20 + jl + 8);
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const C = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
    return new C(bin, (v.byteOffset || 0) + (a.byteOffset || 0), a.count * n).slice(); };
  const out = {};
  j.nodes.forEach(n => { if (n.mesh === undefined) return;
    const pr = j.meshes[n.mesh].primitives[0], g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(acc(pr.attributes.POSITION), 3));
    if (pr.attributes.NORMAL) g.setAttribute('normal', new T.BufferAttribute(acc(pr.attributes.NORMAL), 3));
    if (pr.indices !== undefined) g.setIndex(new T.BufferAttribute(acc(pr.indices), 1));
    if (!pr.attributes.NORMAL) g.computeVertexNormals();
    g.rotateX(-Math.PI / 2);                    // Z-up, mặt -Y  ->  Y-up, mặt +Z
    g.computeBoundingBox();
    out[n.name] = { geo: g, mat: j.materials[pr.material].name };
  });
  return out;
}
