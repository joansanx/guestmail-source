"""Loopback only, no GuestMail credentials, no arbitrary fetch targets."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import os,json,re,urllib.parse as url,urllib.request as http,xml.etree.ElementTree as ET,unicodedata,time
from pathlib import Path
from functools import lru_cache

def read(endpoint):
    with http.urlopen(endpoint,timeout=12) as res:
        data=res.read(10000001)
        if len(data)>10000000:raise ValueError()
        return data

def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD",s.casefold()) if c.isalnum() or c==" ")

def recent(city,cc,lang,events):
    terms=("festival OR concierto OR exposición OR teatro" if events else "turismo OR cultura OR patrimonio OR movilidad") if lang=="es" else ("festival OR concert OR exhibition OR theatre" if events else "travel OR culture OR heritage OR tourism")
    params=dict(q='"'+city+'" ('+terms+') when:10d',hl=lang,gl=cc,ceid=cc+":"+lang)
    now=datetime.now(timezone.utc)
    for it in ET.fromstring(read("https://news.google.com/rss/search?"+url.urlencode(params))).findall(".//item"):
        title=it.findtext("title","").rsplit(" - ",1)[0]
        link=it.findtext("link","")
        if not link.startswith("https://news.google.com/rss/articles/") or len(link)>1500:continue
        if not re.search(r"\b"+re.escape(norm(city))+r"\b",norm(title)) or not 20<len(title)<135:continue
        if re.search(r"new york times|new york post|emily in paris|mort|death|traged|crimen|muer|kill|accident|arrest|cancel|herido|strike|ayer|today|tonight|mañana|hoy|fin de semana|weekend|suspend|guerra|descuent|oferta",title,re.I):continue
        published=parsedate_to_datetime(it.findtext("pubDate"))
        if now-timedelta(days=10)<=published<=now:
            return dict(title=title,url=link,date=str(published.date()),publisher=it.findtext("source","Google News"),lead=events)
    return None

def agenda(city,cc):
    today=datetime.now(timezone.utc).date()
    start=str(today+timedelta(days=2))
    stop=str(today+timedelta(days=30))
    key=cc+":"+city.casefold()
    rows=json.loads(Path(__file__).with_name("events.json").read_text()).get(key,[])
    if key=="FR:paris":
        params={"where":"date_start >= '"+start+"'","limit":40,"order_by":"date_start"}
        feed=json.loads(read("https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/records?"+url.urlencode(params)))
        rows=[[e["title"],e["date_start"][:10],e["address_name"],e["url"]] for e in feed["results"] if e["address_city"]=="Paris"]
    if key=="ES:madrid":
        try:
            feed=json.loads(read("https://datos.madrid.es/egob/catalogo/206974-0-agenda-eventos-culturales-100.json"))
            rows=[[e["title"],e["dtstart"][:10],e.get("event-location"),e["link"].replace("http://www.madrid.es/","https://www.madrid.es/")] for e in feed["@graph"] if e.get("dtstart") and e.get("link")]+rows
        except Exception:pass
    for title,date,venue,link in sorted(rows,key=lambda x:x[1]):
        if not (venue and title and link and start<=date<=stop and len(title)<110 and len(venue)<90):continue
        if re.search(r"TBA|parking|VIP|upgrade|tickets only|online|cancel",title+" "+venue,re.I):continue
        if not link.startswith("https://") or not re.fullmatch(r"(?:www\.)?(?:madrid\.es|paris\.fr|ticketmaster\.(?:com|ca|ie|es|co\.uk|com\.au|com\.mx|nl|de))",url.urlparse(link).hostname or ""):continue
        return dict(title=title,date=date,venue=venue,url=link)
    return None

@lru_cache(maxsize=128)
def lookup(city,cc,lang,bucket):
    with ThreadPoolExecutor(max_workers=3) as pool:
        futures=[pool.submit(recent,city,cc,lang,False),pool.submit(agenda,city,cc),pool.submit(recent,city,cc,lang,True)]
        def result(f):
            try:return f.result()
            except Exception:return None
        news,event,lead=map(result,futures)
        if news and lead and news["url"]==lead["url"]:lead=None
        return [news,event or lead]

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        try:
            q=url.parse_qs(url.urlparse(self.path).query)
            city,cc,lang=(q[k][0] for k in ("city","country","lang"))
            if not (len(city)<=60 and re.fullmatch(r"[^\W\d_]+(?:[ '’-][^\W\d_]+)*",city) and len(city)<=60 and re.fullmatch("[A-Z]{2}",cc) and lang in ("en","es")):raise ValueError()
            body=json.dumps(lookup(city,cc,lang,int(time.time()/1800))).encode()
        except Exception:
            self.send_error(400)
            return
        self.send_response(200)
        self.send_header("Content-Type","application/json")
        self.end_headers()
        self.wfile.write(body)

if __name__=="__main__":ThreadingHTTPServer(("127.0.0.1",3198 if os.environ.get("GUESTMAIL_RESEARCH_LIVE")=="true" else 3197),Handler).serve_forever()
