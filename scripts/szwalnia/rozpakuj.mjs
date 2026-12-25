import fs from 'node:fs'; import { gunzipSync } from 'node:zlib';
const P='/home/user/projekt-warszawa/public/postacie/', out={};
for (const f of ['szafa.dat','siatki.dat']) { const b=gunzipSync(fs.readFileSync(P+f)), n=b.readUInt32LE(0), info=JSON.parse(b.subarray(4,4+n).toString()); const at=4+n; out[f]=info; fs.writeFileSync(`/tmp/bl/dane/${f}.bin`, b.subarray(at)); fs.writeFileSync(`/tmp/bl/dane/${f}.json`, JSON.stringify(info)); }
console.log(Object.keys(out['szafa.dat']), JSON.stringify(out['szafa.dat'].czesci[0]).slice(0,900)); console.log(JSON.stringify(out['szafa.dat'].ciala[0]).slice(0,900)); console.log(Object.keys(out['siatki.dat']), JSON.stringify(out['siatki.dat'].modele[0]).slice(0,700));
