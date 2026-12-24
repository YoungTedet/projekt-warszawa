// Karty roślin do public/img/rosliny.webp. 1. node scripts/rosliny/serwer.mjs  2. otwórz http://127.0.0.1:19613/piek.html (zapisze piek.png)  3. python3 scripts/rosliny/zloz.py scripts/rosliny/piek.png public/img/rosliny.webp
// Modele Poly Haven (docs/tekstury.md) muszą leżeć w robocze/wzorzec/zrodla.
import {fileURLToPath} from 'node:url';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';const R=fileURLToPath(new URL('../../',import.meta.url)),S=fileURLToPath(new URL('./',import.meta.url));
http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{fs.writeFileSync(S+'piek.png',Buffer.concat(b));r.end('ok')});return}
const p=u==='/piek.html'?S+'piek.html':path.join(R,path.normalize(u));if(!p.startsWith(R)&&p!==S+'piek.html'){r.statusCode=403;return r.end()}
fs.readFile(p,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png'}[path.extname(p)]??'application/octet-stream');r.end(d)})}).listen(19613,'127.0.0.1');
