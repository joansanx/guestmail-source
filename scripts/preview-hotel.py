"""Loopback-only reader for the isolated GuestMail preview. Public HTTPS HTML only."""
import http.client
import ipaddress
import os
import json
import re
import socket
import ssl
import time
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urljoin, urlsplit
from threading import BoundedSemaphore

PORT = int(os.environ.get("HOTEL_PORT","3196"))
LIMIT = BoundedSemaphore(3)


class Extract(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = self.heading = 0
        self.styles, self.links, self.locations, self.tones = [], [], [], []
        self.in_style = self.ld = False
        self.country=""
        self.summary, self.headings, self.body = [], [], []

    def handle_starttag(self, tag, attrs):
        if tag=='script':
            self.ld=dict(attrs).get('type')=='application/ld+json'
        if tag=='style':
            self.in_style=True
        if tag in ('script','style' ,'svg','noscript','nav','footer','template'):
            self.skip += 1
        if self.skip:
            return
        if tag in ('title','h1','h2'):
            self.heading += 1
        a = dict(attrs)
        if a.get('style'):
            self.styles.append(a['style'][:1000])
        if tag=='link' and 'stylesheet' in (a.get('rel') or '').lower().split() and a.get('href'):
            self.links.append(a['href'])
        if tag=='meta':
            field=(a.get('property') or a.get('name') or '').lower()
            value=a.get('content') or ''
            if field in ('theme-color','msapplication-tilecolor'):
                self.tones.append(value)
            if field in ('og:locality','business:contact_data:locality','geo.placename'):
                self.locations.append(value[:60])
            if field in ('business:contact_data:country_name','geo.region'):
                self.country=value.split('-')[0].upper()[:2] if re.fullmatch('[a-zA-Z]{2}(-.*)?',value) else ''

        if tag == 'meta' and (a.get('name') == 'description' or a.get('property') == 'og:description'):
            self.summary.append(a.get('content') or '')

    def handle_endtag(self, tag):
        if tag=='script':
            self.ld=False
        if tag=='style':
            self.in_style=False
        if tag in ('script','style','svg','noscript','nav','footer','template'):
            self.skip = max(0, self.skip - 1)
        if tag in ('title','h1','h2'):
            self.heading = max(0, self.heading - 1)

    def handle_data(self, data):
        if self.ld and len(data)<160000:
            try:
                root=json.loads(data)
                groups=root if isinstance(root,list) else [root]
                for part in groups[:40]:
                    if not isinstance(part,dict):
                        continue
                    graph=part.get('@graph',[])
                    for entry in [part]+(graph[:50] if isinstance(graph,list) else []):
                        if not isinstance(entry,dict):
                            continue
                        address=entry.get('address')
                        if not isinstance(address,dict):
                            continue
                        city=address.get('addressLocality')
                        country=address.get('addressCountry')
                        if isinstance(country,dict):
                            country=country.get('name')
                        if isinstance(city,str) and city.strip():
                            self.locations.append(city.strip()[:60])
                            if isinstance(country,str) and re.fullmatch('[a-zA-Z]{2}',country):
                                self.country=country.upper()
            except (ValueError,RecursionError):
                pass
        if self.in_style:
            self.styles.append(data)
        if not self.skip and data.strip():
            if self.heading:
                self.headings.append(data)
            elif len(data.strip()) > 60:
                self.body.append(data)

    def text(self):
        parts = [re.sub(r'\s+', ' ', x).strip() for x in self.headings[:5]+self.summary+self.body]
        clean = [x for x in dict.fromkeys(parts) if not re.search(r'@|https?:|www\.|cookie|privacy|javascript|(?:\d[ .()-]*){7}', x, re.I)]
        return ' · '.join(clean)[:1800]


def destination(url):
    u = urlsplit(url)
    host = u.hostname or ''
    if (len(url)>500 or u.scheme!='https' or u.username is not None or u.port not in (443,None)
            or u.query or u.fragment or not re.fullmatch(r'(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}', host)
            or re.search(r'[\s\\]',url)):
        raise ValueError()
    ips = {ipaddress.ip_address(x[4][0]) for x in socket.getaddrinfo(host,443,socket.AF_INET,socket.SOCK_STREAM)}
    if not ips or not all(i.is_global and not i.is_multicast and not i.is_reserved for i in ips):
        raise ValueError()
    return host, str(sorted(ips)[0]), u.path or '/'


def design(doc,url,deadline):
    # Read at most two same-host stylesheets. Never execute CSS or follow any url() resource.
    for ref in doc.links[:2]:
        if time.monotonic() > deadline-2:
            break
        try:
            u=urlsplit(urljoin(url,ref))
            if u.netloc!=urlsplit(url).netloc or u.scheme!='https' or not u.path.endswith('.css'):
                continue
            host,ip,path=destination(u._replace(query='',fragment='').geturl())
            with socket.create_connection((ip,443),timeout=2) as raw:
                with ssl.create_default_context().wrap_socket(raw,server_hostname=host) as sock:
                    sock.sendall(('GET '+path+' HTTP/1.1\r\nHost: '+host+'\r\nAccept: text/css\r\nConnection: close\r\n\r\n').encode('ascii'))
                    with http.client.HTTPResponse(sock) as r:
                        r.begin()
                        if r.status==200 and r.headers.get_content_type()=='text/css':
                            data=bytearray()
                            while time.monotonic()<deadline and len(data)<240000:
                                chunk=r.read1(8192)
                                if not chunk: break
                                data.extend(chunk)
                            doc.styles.append(data.decode('utf-8','replace'))
        except (ValueError,OSError,http.client.HTTPException):
            continue
    css=' '.join(doc.styles)[:1000000].lower()
    css=re.sub(r'url\([^)]*\)','',css)
    primary=re.findall(r'--[\w-]*(?:primary|brand|accent)[\w-]*\s*:\s*(#[a-f0-9]{6})\b',css)
    shades=re.findall(r'(?:color|background|background-color)\s*:\s*(#[a-f0-9]{6}|#[a-f0-9]{3})\b',css)
    from collections import Counter
    palette=list(dict.fromkeys(doc.tones+primary+[k for k,_ in Counter(shades).most_common(20)]))
    fonts=re.findall(r'font-family\s*:\s*([^;}]{1,120})',css)
    return {'palette':[c for c in palette if re.fullmatch(r'#[a-fA-F0-9]{6}|#[a-fA-F0-9]{3}',c)][:16],
            'serif':any(re.search(r'georgia|times new|playfair|garamond|baskerville|lora|didot|cormorant|(?<!-)\bserif\b',f) for f in fonts),
            'rounded':bool(re.search(r'border-radius\s*:\s*(?:[1-9]\d+px|[1-9]rem)',css)),
            'city':next(iter(doc.locations),''),'country':getattr(doc,'country','')}


def read(url):
    deadline = time.monotonic()+12
    for _ in range(4):
        host, ip, path = destination(url)
        conn = http.client.HTTPSConnection(host, timeout=4)
        try:
            # Pin the validated IPv4 address and verify TLS against the original name.
            with socket.create_connection((ip,443), timeout=4) as raw:
                conn.sock = ssl.create_default_context().wrap_socket(raw, server_hostname=host)
                conn.request('GET',path,headers={'Accept':'text/html','User-Agent':'GuestMail/1.0 hotel preview','Connection':'close'})
                res = conn.getresponse()
                if res.status in (301,302,303,307,308):
                    url = urljoin(url,res.getheader('location'))
                    continue
                if res.status!=200 or res.headers.get_content_type()!='text/html' or res.getheader('Content-Encoding','identity')!='identity':
                    raise ValueError()
                buf = bytearray()
                while len(buf)<600000 and time.monotonic()<deadline:
                    chunk = res.read1(16384)
                    if not chunk:
                        break
                    buf.extend(chunk)
                doc = Extract()
                doc.feed(buf.decode('utf-8','replace'))
                text = doc.text()
                if len(text)<40:
                    raise ValueError()
                return {'source':url,'text':text,'design':design(doc,url,deadline)}
        finally:
            conn.close()
    raise ValueError()


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def do_POST(self):
        if self.path!='/hotel' or self.headers.get('Host')!=f'127.0.0.1:{PORT}' or not LIMIT.acquire(False):
            return self.send_error(403)
        try:
            self.connection.settimeout(4)
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<1024:
                raise ValueError()
            data=json.dumps(read(json.loads(self.rfile.read(n))['url'])).encode()
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.end_headers()
            self.wfile.write(data)
        except Exception:
            self.send_error(422)
        finally:
            LIMIT.release()


if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
