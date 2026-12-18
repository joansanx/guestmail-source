"""Generate a public preview fixture locally. No credentials in the output."""
import datetime as dt, json, pathlib, sys, urllib.parse, urllib.request
key=(pathlib.Path.home()/".config/ticketmaster/api_key").read_text().strip()
today=dt.date.today()
out={}
for pair in sys.argv[1:]:
    cc,city=pair.split(":",1)
    args=dict(city=city,countryCode=cc,startDateTime=str(today+dt.timedelta(days=2))+"T00:00:00Z",endDateTime=str(today+dt.timedelta(days=29))+"T00:00:00Z",sort="date,asc",size=50,apikey=key)
    try:
        feed=json.load(urllib.request.urlopen("https://app.ticketmaster.com/discovery/v2/events.json?"+urllib.parse.urlencode(args),timeout=10))
        events=[]
        for e in feed.get("_embedded",{}).get("events",[]):
            if not e.get("_embedded",{}).get("venues"):continue
            v=e["_embedded"]["venues"][0]
            if not v.get("name") or not v.get("city") or not v.get("country"):continue
            if e["dates"]["status"]["code"]!="onsale" or v["country"]["countryCode"]!=cc or v["city"]["name"].casefold()!=city.casefold():continue
            if key in e["url"] or not e["url"].startswith("https://"):continue
            events.append([e["name"],e["dates"]["start"]["localDate"],v["name"],e["url"].split("?")[0]])
        out[cc+":"+city.casefold()]=events[:25]
        print(city,len(events),file=sys.stderr)
    except Exception as err:print(city,type(err).__name__,file=sys.stderr)
data=json.dumps(out,ensure_ascii=False)
if key and key not in data:print(data)
