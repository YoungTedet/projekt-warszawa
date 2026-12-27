// The photo key also identifies the body file and stays stable in saved links.
export function castKeys(photo) {
  return {
    main: photo.key.replace('-photo', '-cast'),
    hair: photo.id === 'A03' ? photo.key.replace('-photo', '-hair') : null
  }
}

// Call on the private, unmodified clone of a core scene. The caller must
// keep both cache entries pinned and clone geometries/materials in its
// standard per-actor pass before modifying or disposing them.
export function attachSourceHair(rig, hairScene) {
  const pieces = hairScene.children.filter(m => m.isSkinnedMesh)
  if (pieces.length !== 1 || pieces[0].material.name !== 'Włosy') {
    throw new Error('Niepoprawny plik fryzury')
  }
  const donor = pieces[0]
  let skin, duplicate = false
  rig.traverse(m => {
    if (!m.isSkinnedMesh) return
    if (m.material.name === 'Cera') skin = m
    if (m.material.name === 'Włosy') duplicate = true
  })
  if (duplicate) throw new Error('Postać ma już włosy')
  const target = skin?.skeleton, source = donor.skeleton
  if (!target || target.bones.length !== source.bones.length ||
      target.bones.some((b, i) => b.name !== source.bones[i].name ||
        !target.boneInverses[i].equals(source.boneInverses[i]))) {
    throw new Error('Niezgodny szkielet fryzury')
  }
  const hair = donor.clone(false)
  hair.skeleton = target
  // In both source GLBs this single root mesh follows the accessory group.
  const at = rig.children.findIndex(m => m.name === 'Akcesoria')
  rig.add(hair)
  if (at >= 0) {
    rig.children.pop()
    rig.children.splice(at + 1, 0, hair)
  }
  return hair
}
