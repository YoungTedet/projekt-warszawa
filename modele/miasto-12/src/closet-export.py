"""Lokalny, jednorazowy odbiornik eksportu z Three.js. Działa tylko na loopback."""
import re, subprocess, hashlib
from pathlib import Path
from serve import Request, ThreadingHTTPServer, root
folder=root/'closet'
folder.mkdir(exist_ok=True)
port=48132
class Writer(Request):
 def do_GET(self,body=True):
  if self.path.startswith('/bake?') or self.path=='/bake.js':
   script=self.path=='/bake.js'
   data=(root.parent/'tmp/jury/bake.js').read_bytes() if script else b'<!doctype html><meta charset=utf-8><title>Eksport garderoby</title><body><pre></pre><script type=module src="bake.js"></script>'
   self.send_response(200);self.send_header('Content-Type','text/javascript' if script else 'text/html');self.send_header('Cache-Control','no-store');self.end_headers()
   if body:self.wfile.write(data)
  else:super().do_GET(body)
 def do_POST(self):
  if self.headers.get('Origin')!=f'http://127.0.0.1:{port}' or not re.fullmatch('/(map|[a-zA-Z0-9_-]+-[0-3][.]glb)',self.path):return self.send_error(403)
  size=int(self.headers.get('Content-Length',0))
  if not 16<size<25000000:return self.send_error(413)
  data=self.rfile.read(size)
  if self.path=='/map':
   if not data.startswith(b'\x89PNG\r\n\x1a\n'):return self.send_error(415)
   name=hashlib.sha256(data).hexdigest()[:24]+'.webp'
   if not (folder/name).exists():
    blob=subprocess.run(['cwebp','-quiet','-q','92','-m','3','-o','-','--','-'],input=data,capture_output=True,check=True).stdout
    (folder/name).write_bytes(blob)
  else:
   if not data.startswith(b'glTF'):return self.send_error(415)
   name=self.path[1:]
   (folder/name).write_bytes(data)
   print(name,len(data),flush=True)
  self.send_response(200);self.end_headers();self.wfile.write(name.encode())
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',port),Writer).serve_forever()

