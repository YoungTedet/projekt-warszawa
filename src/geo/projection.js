// Lokalna projekcja równoodległościowa. Metry; x = wschód, z = południe, y = góra.
const R = 6378137;
const RAD = Math.PI / 180;

export function createProjection({ lat, lon }) {
  const kx = R * RAD * Math.cos(lat * RAD);
  const kz = R * RAD;
  return {
    toLocal: (la, lo) => [(lo - lon) * kx, -(la - lat) * kz],
    toGeo: (x, z) => ({ lat: lat - z / kz, lon: lon + x / kx }),
  };
}

export function bboxToLocal(bbox, proj) {
  const [minX, maxZ] = proj.toLocal(bbox.south, bbox.west);
  const [maxX, minZ] = proj.toLocal(bbox.north, bbox.east);
  return { minX, minZ, maxX, maxZ };
}
