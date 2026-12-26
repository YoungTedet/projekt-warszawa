from pathlib import Path
import json,re,sys
from rigs import build
# Submeshes retain the donor's UVs, local normals, expression blend shapes,
# eyebrows, eyelashes, eyes, inside of mouth and teeth. Rig alignment in heads.mjs.
names=re.findall(r"^ '([^']+)'",Path('src/portraits.mjs').read_text(),flags=re.M)
ids=[person.split()[0] for group in names for person in group.split(',')]
assert len(ids)==len(set(ids))==64
for i,k in enumerate(ids):
 if k in ['A03','B05']:continue
 base=('f-' if i<32 else 'm-')+chr(97+i//26)+chr(97+i%26)
 if Path('web/rigs/'+base+'-low.glb').exists():continue
 try:build(base,k,True)
 except Exception:
  import traceback
  print('FAILED',k,flush=True)
  traceback.print_exc()
