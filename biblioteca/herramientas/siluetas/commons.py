"""Busca en Wikimedia Commons (archivos) y lista título, tamaño, licencia y miniatura; o descarga una miniatura.
uso: commons.py buscar "<términos>" [n]
     commons.py bajar "<File:titulo>" <ancho> <destino>
"""
import json
import sys
import urllib.parse
import urllib.request

UA = {"User-Agent": "VideoMakerRefs/1.0 (reference lookup; generic client)"}
API = "https://commons.wikimedia.org/w/api.php?"


def get(params):
    url = API + urllib.parse.urlencode(params)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return json.loads(r.read().decode("utf8"))


if sys.argv[1] == "buscar":
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 15
    d = get({"action": "query", "generator": "search", "gsrsearch": sys.argv[2] + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": n,
             "prop": "imageinfo", "iiprop": "size|extmetadata|url", "iiurlwidth": 400, "format": "json"})
    for p in sorted(d.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)):
        ii = p["imageinfo"][0]
        lic = ii.get("extmetadata", {}).get("LicenseShortName", {}).get("value", "?")
        print(f'{p["title"]} | {ii["width"]}x{ii["height"]} | {lic}')
elif sys.argv[1] == "bajar":
    d = get({"action": "query", "titles": sys.argv[2], "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": int(sys.argv[3]), "format": "json"})
    p = list(d["query"]["pages"].values())[0]
    ii = p["imageinfo"][0]
    url = ii["thumburl"]
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        data = r.read()
    if len(data) > 3_000_000:
        raise SystemExit("demasiado grande")
    open(sys.argv[4], "wb").write(data)
    print("ok", len(data), ii.get("extmetadata", {}).get("LicenseShortName", {}).get("value", "?"))
