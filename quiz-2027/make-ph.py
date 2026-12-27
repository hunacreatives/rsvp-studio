# Makes quiz-2027/src/ph.js: a sharp coast of the Philippines, the lines between the provinces, and where each province is.
# python3 -I quiz-2027/make-ph.py <folder with the Natural Earth 1:10m files> (public domain, naturalearthdata.com:
# ne_10m_land, ne_10m_minor_islands, ne_10m_admin_1_states_provinces, as .geojson)
import json, sys, os
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "src", "ph.js")
BOX = (115.5, 4.2, 127.5, 21.6)
# code: name, other words people type, and a better middle than the file has
P = {l.split("|")[0]: l.split("|")[1:] for l in """NCR|Metro Manila|ncr manila quezon city makati taguig bgc pasig pasay caloocan paranaque parañaque las pinas piñas mandaluyong marikina muntinlupa alabang san juan navotas malabon valenzuela pateros|121.03,14.58
ABR|Abra|bangued|
AGN|Agusan del Norte|butuan cabadbaran|125.53,9.0
AGS|Agusan del Sur|bayugan prosperidad|
AKL|Aklan|kalibo boracay malay|122.3,11.6
ALB|Albay|legazpi tabaco ligao|
ANT|Antique|san jose|122.08,11.15
APA|Apayao|kabugao|
AUR|Aurora|baler|121.55,15.85
BAS|Basilan|isabela city lamitan|122.05,6.55
BAN|Bataan|balanga|
BTN|Batanes|basco|121.97,20.43
BTG|Batangas|lipa tanauan nasugbu|
BEN|Benguet|baguio la trinidad|
BIL|Biliran|naval|
BOH|Bohol|tagbilaran panglao|
BUK|Bukidnon|malaybalay valencia|
BUL|Bulacan|malolos meycauayan san jose del monte|
CAG|Cagayan|tuguegarao|
CAN|Camarines Norte|daet|
CAS|Camarines Sur|naga iriga|
CAM|Camiguin|mambajao|
CAP|Capiz|roxas|
CAT|Catanduanes|virac|
CAV|Cavite|bacoor imus dasmarinas dasmariñas tagaytay general trias|
CEB|Cebu|cebu city mandaue lapu-lapu lapu lapu mactan talisay toledo|123.75,10.35
NCO|Cotabato (North Cotabato)|kidapawan|124.95,7.2
COM|Davao de Oro|compostela valley nabunturan|
DAV|Davao del Norte|tagum panabo samal|
DAS|Davao del Sur|davao city digos|125.42,6.95
DVO|Davao Occidental|malita|125.55,6.2
DAO|Davao Oriental|mati|
DIN|Dinagat Islands|san jose|125.6,10.15
EAS|Eastern Samar|borongan|125.4,11.6
GUI|Guimaras|jordan|
IFU|Ifugao|banaue lagawe|
ILN|Ilocos Norte|laoag|
ILS|Ilocos Sur|vigan candon|
ILI|Iloilo|iloilo city passi|
ISA|Isabela|ilagan cauayan santiago|
KAL|Kalinga|tabuk|
LUN|La Union|san fernando elyu|
LAG|Laguna|calamba santa rosa binan biñan san pedro los banos baños|
LAN|Lanao del Norte|iligan tubod|
LAS|Lanao del Sur|marawi|
LEY|Leyte|tacloban ormoc|
MGN|Maguindanao del Norte|cotabato city|124.22,7.15
MGS|Maguindanao del Sur|buluan|124.5,6.88
MAD|Marinduque|boac|
MAS|Masbate|masbate city|
MSC|Misamis Occidental|oroquieta ozamiz tangub|
MSR|Misamis Oriental|cagayan de oro cdo gingoog el salvador|
MOU|Mountain Province|bontoc sagada|
NEC|Negros Occidental|bacolod silay kabankalan|
NER|Negros Oriental|dumaguete bais|
NSA|Northern Samar|catarman|
NUE|Nueva Ecija|cabanatuan gapan palayan|
NUV|Nueva Vizcaya|bayombong|
MDC|Occidental Mindoro|mamburao san jose|120.95,12.9
MDR|Oriental Mindoro|calapan puerto galera|
PLW|Palawan|puerto princesa el nido coron|118.55,9.75
PAM|Pampanga|angeles clark san fernando|
PAN|Pangasinan|dagupan urdaneta alaminos lingayen|
QUE|Quezon|lucena tayabas|
QUI|Quirino|cabarroguis|
RIZ|Rizal|antipolo taytay cainta|
ROM|Romblon|sibuyan tablas|
WSA|Samar|catbalogan calbayog|
SAR|Sarangani|alabel glan|
SIG|Siquijor|larena|
SOR|Sorsogon|sorsogon city|
SCO|South Cotabato|general santos gensan koronadal|124.9,6.3
SLE|Southern Leyte|maasin|124.98,10.3
SUK|Sultan Kudarat|tacurong isulan|
SLU|Sulu|jolo|121.1,5.95
SUN|Surigao del Norte|surigao city siargao|125.55,9.6
SUR|Surigao del Sur|bislig tandag|
TAR|Tarlac|tarlac city|
TAW|Tawi-Tawi|bongao|119.9,5.1
ZMB|Zambales|olongapo subic iba|
ZAN|Zamboanga del Norte|dipolog dapitan|
ZAS|Zamboanga del Sur|zamboanga city pagadian|
ZSI|Zamboanga Sibugay|ipil|""".splitlines()}
load = lambda n: json.load(open(os.path.join(D, n + ".geojson"), encoding="utf8"))["features"]
polys = lambda g: [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
def clip(r, i, v, keep):  # one side of the box
    o = []
    for a, b in zip(r, r[1:] + r[:1]):
        A, B = keep(a[i], v), keep(b[i], v)
        if A: o.append(a)
        if A != B:
            t = (v - a[i]) / (b[i] - a[i]); q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q[i] = v; o.append(q)
    return o
def simple(r, e):  # Douglas-Peucker without recursion
    if len(r) < 3: return r
    keep = {0, len(r) - 1}; st = [(0, len(r) - 1)]
    while st:
        a, b = st.pop(); (x, y), (X, Y) = r[a], r[b]; L = ((X - x) ** 2 + (Y - y) ** 2) ** .5; m, k = 0, None
        for i in range(a + 1, b):
            d = abs((X - x) * (r[i][1] - y) - (Y - y) * (r[i][0] - x)) / L if L else ((r[i][0] - x) ** 2 + (r[i][1] - y) ** 2) ** .5
            if d > m: m, k = d, i
        if m > e: keep.add(k); st += [(a, k), (k, b)]
    return [r[i] for i in sorted(keep)]
area = lambda r: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2
def inside(x, y, r):
    c = False
    for (a, b), (A, B) in zip(r, r[1:] + r[:1]):
        if (b > y) != (B > y) and x < (A - a) * (y - b) / (B - b) + a: c = not c
    return c
def pack(r):  # hundredths of a degree, each point as the step from the one before
    o, px, py = [], 0, 0
    for x, y in r:
        x, y = round(x * 100), round(y * 100)
        if o and x == px and y == py: continue
        o += [x - px, y - py]; px, py = x, y
    return o
land = []
for f in load("ne_10m_land") + load("ne_10m_minor_islands"):
    for p in polys(f["geometry"]):
        r = [list(q[:2]) for q in p[0][:-1]]; xs = [q[0] for q in r]; ys = [q[1] for q in r]
        if max(xs) < BOX[0] or min(xs) > BOX[2] or max(ys) < BOX[1] or min(ys) > BOX[3]: continue
        for i, v, k in ((0, BOX[0], lambda a, b: a >= b), (0, BOX[2], lambda a, b: a <= b), (1, BOX[1], lambda a, b: a >= b), (1, BOX[3], lambda a, b: a <= b)):
            r = clip(r, i, v, k) if r else r
        if len(r) > 2 and area(r) > .0009: land.append(r)
# provinces: the cities that stand by themselves in the file belong to the province around them
CITY = {"BCD": "NEC", "MDE": "CEB", "LAP": "CEB", "MNL": "NCR", "MAG": "MGN"}; NAMED = {"Davao": "DAS", "Zamboanga": "ZAS"}
prov, mid = {}, {}
for f in load("ne_10m_admin_1_states_provinces"):
    q = f["properties"]
    if q.get("iso_a2") != "PH": continue
    c = q["iso_3166_2"][3:]; c = CITY.get(c, c)
    if q["type_en"] != "Province" or c == "NCR": c = NAMED.get(q["name"], c)
    if q["name"] == "Cotabato" and q["type_en"] != "Province": c = "MGN"
    prov.setdefault(c, []).extend([[tuple(round(v, 6) for v in z[:2]) for z in p[0][:-1]] for p in polys(f["geometry"])])
    if q["type_en"] == "Province": mid.setdefault(c, (q["longitude"], q["latitude"]))
own = {}
for c, L in prov.items():
    for r in L:
        for a, b in zip(r, r[1:] + r[:1]): own.setdefault((min(a, b), max(a, b)), set()).add(c)
nxt = {}
for (a, b), s in own.items():
    if len(s) > 1: nxt.setdefault(a, set()).add(b); nxt.setdefault(b, set()).add(a)
lines, left = [], {k: set(v) for k, v in nxt.items()}
def walk(a):
    l = [a]
    while left[a]:
        b = left[a].pop(); left[b].discard(a); l.append(b); a = b
        if len(nxt[a]) != 2: break
    return l
for a in [k for k in nxt if len(nxt[k]) != 2] + list(nxt):
    while left[a]: lines.append(walk(a))
places = {}
for c, (n, words, at) in P.items():
    x, y = map(float, at.split(",")) if at else mid[c]
    c_ = {"DVO": "DAS", "MGS": "MGN", "DIN": "SUN"}.get(c, c)
    ok = any(inside(x, y, r) for r in prov.get(c_, [])); on = any(inside(x, y, r) for r in land)
    if not (ok and on): print("LOOK AT", c, n, x, y, "in its province:", ok, "on land:", on)
    places[c] = [n, round(x, 2), round(y, 2), words]
print("provinces in the file but not in the list:", set(prov) - set(P))
A = [pack(simple(r + r[:1], .011)[:-1]) for r in land]; B = [pack(simple(l, .011)) for l in lines]
A = [r for r in A if len(r) > 5]; B = [r for r in B if len(r) > 3]
j = lambda v: json.dumps(v, separators=(",", ":"), ensure_ascii=False)
open(OUT, "w", encoding="utf8").write(f"""// Made by quiz-2027/make-ph.py from Natural Earth (public domain). Do not edit here.
// PHC: the coast, PHL: the lines between provinces (hundredths of a degree, step by step), PHP: every province, where it is, and the cities people type
const PHBOX={j(BOX)},PHC={j(A)},PHL={j(B)},
PHP={j(places)};
""")
print(len(P), "provinces,", len(A), "islands,", sum(map(len, A)) // 2, "points,", len(B), "lines,", os.path.getsize(OUT) // 1024, "KB")
