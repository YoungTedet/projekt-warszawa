from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import re,sys,mimetypes,shutil
from urllib.parse import urlsplit,unquote
root=Path(__file__).resolve().parents[1]/'web'
class Request(BaseHTTPRequestHandler):
 def do_HEAD(self):self.do_GET(False)
 def do_GET(self,body=True):
  name=unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
  folder=root
  if name.startswith('miasto/'):
   name=name[7:] or 'index.html'
   folder=root.parent/'miasto'
  elif not re.fullmatch(r'(?:[a-z0-9_-]+\.(?:html|js|css|json|mjs|jpg|webp)|closet/[a-zA-Z0-9_-]+[.](?:glb|webp|json)|(?:wardrobe|rigs)/[fm](?:-[a-z]+){0,2}\.glb)',name):return self.send_error(404)
  p=(folder/name).resolve()
  if not p.is_relative_to(folder) or not p.is_file():return self.send_error(404)
  br=p.with_name(p.name+'.br')
  m=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
  self.send_response(200)
  if 'br' in self.headers.get('Accept-Encoding','') and br.is_file() and br.stat().st_mtime>=p.stat().st_mtime:
   p=br;self.send_header('Content-Encoding','br')
  self.send_header('Vary','Accept-Encoding');self.send_header('Content-Type',m)
  self.send_header('Content-Length',str(p.stat().st_size));self.send_header('Cache-Control','no-cache')
  self.end_headers()
  if body:
   with p.open('rb') as f:shutil.copyfileobj(f,self.wfile)
 def log_message(self,*a):pass
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',47924),Request).serve_forever()

