"""Builds data/taxonomy.json from the client's category tree (kategoriis_xe.xlsx).
Order and nesting come from the sheet; English names, slugs and typo fixes are added here."""
import openpyxl, json, re, sys
src = sys.argv[1]; dst = sys.argv[2]
ws = openpyxl.load_workbook(src)["kategoriis xe"]
rows = []
for r in ws.iter_rows(values_only=True):
    cells = [(i, c) for i, c in enumerate(r) if c not in (None, "")]
    if not cells or str(cells[0][1]).strip().startswith("*"): continue
    rows.append((cells[0][0], str(cells[0][1]).strip()))

FIX = {  # spelling fixes, kept visible in the report
  "ქსელური მოწყობილობებ": "ქსელური მოწყობილობები",
  "გარე აქტივობების": "გარე აქტივობები",
  "მუსიკა და ინსტრუმენტებ": "მუსიკა და ინსტრუმენტები",
  "ბავშვბის ჰიგიენა და აქსესუარები": "ბავშვის ჰიგიენა და აქსესუარები",
  "10+ წლი": "10+ წლის",
  "გათბობა გაგრილების ტექნიკა": "გათბობა-გაგრილების ტექნიკა",
}
# (slug, English name) in sheet order
EN = [
 ("computers","Computers"),("laptops","Laptops"),("desktop-pcs","Desktop PCs"),("monitors","Monitors"),("pc-components","PC components"),
 ("cpus","Processors"),("graphics-cards","Graphics cards"),("motherboards","Motherboards"),("ram","RAM"),("storage","SSD / HDD drives"),
 ("printers-scanners","Printers and scanners"),("networking","Networking"),("office-equipment","Office equipment"),
 ("phones-gadgets","Phones and gadgets"),("smartphones","Smartphones"),("tablets","Tablets"),("smartwatches","Smartwatches"),("headphones","Headphones"),
 ("speakers-audio","Speakers and audio"),("chargers-cables","Chargers and cables"),("phone-cases","Phone cases and protection"),
 ("tv-audio-video","TV and audio-video"),("tvs","TVs"),("projectors","Projectors"),("home-cinema","Home cinema"),("soundbars","Soundbars"),("tv-accessories","TV accessories"),
 ("appliances","Home appliances"),("large-appliances","Large appliances"),("fridges","Refrigerators"),("washing-machines","Washing machines"),("dishwashers","Dishwashers"),
 ("small-appliances","Small appliances"),("vacuums","Vacuum cleaners"),("irons","Irons"),("coffee-machines","Coffee machines"),("blenders-mixers","Blenders and mixers"),
 ("heating-cooling","Heating and cooling"),
 ("gaming","Gaming"),("consoles","Game consoles"),("gaming-chairs","Gaming chairs"),("gaming-monitors","Gaming monitors"),("playstation-xbox","PlayStation / Xbox"),
 ("gaming-laptops-pcs","Gaming laptops and PCs"),("gaming-keyboards-mice","Keyboards and mice"),("gaming-headsets","Gaming headsets"),("controllers","Controllers and accessories"),
 ("home-interior","Home and interior"),("furniture","Furniture"),("chairs","Chairs"),("tables","Tables"),("armchairs","Armchairs"),("wardrobes","Wardrobes"),
 ("lighting","Lighting"),("kitchen-accessories","Kitchen accessories"),("home-decor","Home decor"),("organizers","Organizers"),
 ("beauty-care","Beauty and personal care"),("hair-care-tech","Hair care tools"),("shavers-trimmers","Shavers and trimmers"),("skincare","Skincare"),("personal-hygiene","Personal hygiene"),
 ("office-workspace","Office and workspace"),("office-chairs","Office chairs"),("desks","Desks"),("office-keyboards-mice","Keyboards and mice"),("ups-power","UPS and power strips"),("stationery","Stationery"),
 ("sports-leisure","Sports and leisure"),("fitness","Fitness equipment"),("bikes","Bicycles and accessories"),("outdoor","Outdoor activities"),
 ("music","Music and instruments"),("instruments","Musical instruments"),("music-audio-tech","Audio equipment"),("music-accessories","Music accessories"),("dj-studio","DJ and studio"),("vinyl","Vinyl and turntables"),
 ("kids","Everything for kids"),("toys","Toys"),("kids-room","Kids' room"),("kids-clothing","Kids' clothing"),("kids-hygiene","Baby hygiene and accessories"),("kids-electronics","Kids' electronics"),
 ("school-creativity","School and creativity"),("car-seats","Car seats"),("strollers","Strollers"),
 ("kids-gifts","Gifts for kids"),("gifts-0-2","Ages 0–2"),("gifts-3-5","Ages 3–5"),("gifts-6-9","Ages 6–9"),("gifts-10-plus","Ages 10+"),("gifts-girls","For girls"),("gifts-boys","For boys"),
]
assert len(EN) == len(rows), (len(EN), len(rows))
nodes, stack, fixes = [], [], []
for (depth, raw), (slug, en) in zip(rows, EN):
    ka = re.sub(r"^\d+\.\s*", "", raw)
    if ka in FIX: fixes.append([ka, FIX[ka]]); ka = FIX[ka]
    stack = stack[:depth]
    parent = stack[-1] if stack else None
    path_ka = [n["name"]["ka"] for n in nodes if n["id"] in [s for s in stack]] 
    node = {"id": slug, "parent": parent, "level": depth + 1, "name": {"ka": ka, "en": en}}
    nodes.append(node); stack.append(slug)
byid = {n["id"]: n for n in nodes}
for n in nodes:
    chain, p = [n], n["parent"]
    while p: chain.insert(0, byid[p]); p = byid[p]["parent"]
    n["path"] = {"ka": " › ".join(c["name"]["ka"] for c in chain), "en": " › ".join(c["name"]["en"] for c in chain)}
assert len({n["id"] for n in nodes}) == len(nodes)
json.dump({"source": "kategoriis_xe.xlsx", "spellingFixes": fixes, "notes": ["Client note: “დამზადებულია საქართველოში” (Made in Georgia) may interest customers — shown as a badge when country_of_manufacture is Georgia."], "nodes": nodes},
          open(dst, "w"), ensure_ascii=False, indent=1)
print(len(nodes), "nodes;", sum(1 for n in nodes if n["level"]==1), "top;", "fixes", len(fixes))
