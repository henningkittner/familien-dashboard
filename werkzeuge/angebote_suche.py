# Henning 6.12.2026: GitHub sucht bei kaufDA nach Paulaner Spezi und den Favoriten aus favoriten.txt
# (Ort Unterhaching, gerundet) und schreibt die Angebots-Objekte nach angebote.txt.
# Aufbau angebote.txt:  "#stand <Unix-Zeit>", dann je Begriff "@@<Begriff>" und darunter ein Angebot (JSON) je Zeile.
# Das Dashboard (angebote.js) liest die Datei direkt von raw.githubusercontent.com.
import re, sys, time, urllib.request

COOKIE = ('location=%7B%22city%22%3A%22Unterhaching%22%2C%22cityDisplayName%22%3A%22Unterhaching%22%2C'
          '%22countryCode%22%3A%22DE%22%2C%22lat%22%3A48.066%2C%22lng%22%3A11.623%2C%22zip%22%3A%2282008%22%7D')
OFFER = re.compile(r'\{"type":"OFFER",[\s\S]*?"currencyCode":"EUR"\}')
SPEZI = "Paulaner Spezi"
# Titel mit diesen Wortteilen passen nie (Snacks, Gebäck, Reisen …), Henning 6.12.
NEIN = re.compile(r"cups|croissant|truffle|dressing|bites|riegel|spaetzle|ohne zucker|filtertuet|reise|kreuzfahrt|hotel|phuket|mexikan|sandwich|schnitte|platte|\beck\b|e:nergy|fruchtzwerge")


def slug(begriff):
    s = begriff.strip()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("Ä", "Ae"), ("Ö", "Oe"), ("Ü", "Ue"), ("ß", "ss")):
        s = s.replace(a, b)
    woerter = re.findall(r"[A-Za-z0-9]+", s)
    return "-".join(w[:1].upper() + w[1:] for w in woerter)


def holen(seite):
    url = "https://www.kaufda.de/Angebote/" + seite
    req = urllib.request.Request(url, headers={"Cookie": COOKIE, "User-Agent": "Mozilla/5.0 (iPad; CPU OS 15_8 like Mac OS X)"})
    try:
        return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
    except Exception as e:
        print("  nicht gefunden:", url, e)
        return ""


def norm(t):
    t = t.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss"), ("\\u00e4", "ae"), ("\\u00f6", "oe"), ("\\u00fc", "ue"), ("\\u00df", "ss")):
        t = t.replace(a, b)
    return t


def passt(z, begriff):
    m = re.search(r'"title":"((?:[^"\\]|\\.)*)"', z)
    b = re.search(r'"brand":"((?:[^"\\]|\\.)*)"', z)
    d = re.search(r'"description":"((?:[^"\\]|\\.)*)"', z)
    text = norm(" ".join(x.group(1) for x in (m, b, d) if x))
    if m and NEIN.search(norm(m.group(1))):
        return False  # z. B. "Peanut Butter Cups" bei Butter, Reisen bei Reis
    return all(w in text for w in re.findall(r"[a-z0-9]+", norm(begriff)))


def suchen(begriff):
    seiten = ["Paulaner", "Spezi"] if begriff == SPEZI else [slug(begriff)]
    if begriff.lower() == "glutenfrei":
        seiten.append("Schaer")  # Henning 6.12.: eigene Rubrik; Schär = glutenfreie Marke
    worte = re.findall(r"[A-Za-z0-9]+", slug(begriff))
    if begriff != SPEZI and len(worte) > 1:
        seiten += [w[:1].upper() + w[1:] for w in worte]  # Fallback: auch die einzelnen Wörter
    treffer, gesehen = [], set()
    for s in seiten:
        for m in OFFER.finditer(holen(s)):
            z = m.group(0).replace("\n", " ")
            idm = re.search(r'\}\},"id":"([^"]+)"', z)
            k = idm.group(1) if idm else z
            ok = passt(z, "spezi" if begriff == SPEZI else begriff)
            if begriff.lower() == "glutenfrei":
                ok = ok or passt(z, "schaer")
            if k in gesehen or not ok:
                continue
            gesehen.add(k)
            treffer.append(z)
    print(begriff, "->", len(treffer))
    return treffer


def main():
    try:
        favs = [l.strip() for l in open("favoriten.txt", encoding="utf-8") if l.strip() and not l.startswith("#")]
    except FileNotFoundError:
        favs = []
    teile = ["#stand %d" % int(time.time())]
    for zeile in [SPEZI] + [f for f in favs if f.lower() != SPEZI.lower()]:
        # Zeile: "Begriff" oder "Begriff | Laden" (Laden = nur diese Kette, filtert das Dashboard)
        b, _, laden = [x.strip() for x in zeile.partition("|")]
        teile.append("@@" + b + ("|" + laden if laden else ""))
        teile.extend(suchen(b))
    with open("angebote.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(teile) + "\n")


if __name__ == "__main__":
    main()
