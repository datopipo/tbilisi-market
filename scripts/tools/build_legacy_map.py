"""Maps every category path in the Spilo import template to a node in data/taxonomy.json."""
import openpyxl, json, sys
src, tax, dst = sys.argv[1:4]
ids = {n["id"] for n in json.load(open(tax))["nodes"]}
E, A, N = "exact", "approximate", "none"
# (main, sub) -> (node, match, note)
RULES = {
 ("Beauty",""): ("beauty-care",E,None), ("Beauty","თმის მოვლა & სტაილერი"): ("hair-care-tech",E,None), ("Beauty","პირადი ჰიგიენა & მოვლა"): ("personal-hygiene",E,None),
 ("Gaming",""): ("gaming",E,None), ("Gaming","სათამაშო კონსოლები"): ("consoles",E,None), ("Gaming","გეიმინგ აქსესუარები"): ("controllers",E,None),
 ("TV | მონიტორები",""): ("tv-audio-video",E,None), ("TV | მონიტორები","ტელევიზორები"): ("tvs",E,None), ("TV | მონიტორები","გეიმინგ მონიტორები"): ("gaming-monitors",E,None),
 ("აუდიო სისტემა",""): ("speakers-audio",E,None), ("აუდიო სისტემა","ბრენდები"): ("speakers-audio",E,None), ("აუდიო სისტემა","ყურსასმენები"): ("headphones",E,None),
 ("აუდიო სისტემა","აუდიო ტექნიკა"): ("speakers-audio",E,None), ("აუდიო სისტემა","მიკროფონები"): ("music-audio-tech",A,"No microphones category; filed under Music › Audio equipment"),
 ("აუდიო სისტემა","აქსესუარები"): ("chargers-cables",E,None), ("აუდიო სისტემა","დამტენი ადაპტერი"): ("chargers-cables",E,None),
 ("აქსესუარები",""): ("phones-gadgets",A,"General accessories; filed under Phones and gadgets"), ("აქსესუარები","ყოველდღიური აქსესუარები"): ("organizers",A,"No bags category; filed under Home › Organizers"),
 ("ბავშვებისთვის",""): ("kids",E,None), ("გეიმინგ აქსესუარები",""): ("controllers",E,None),
 ("ვებკამერები",""): ("office-equipment",A,"No webcams category; filed under Computers › Office equipment"),
 ("თმის მოვლა",""): ("hair-care-tech",E,None),
 ("კამერები",""): (None,N,"The new tree has no photo / camera category"),
 ("კლავიატურები",""): ("office-keyboards-mice",E,None), ("მაუსები",""): ("office-keyboards-mice",E,None),
 ("ლეპტოპები | IT",""): ("laptops",E,None), ("ლეპტოპები | IT","ბრენდები"): ("laptops",E,None), ("ლეპტოპები | IT","ლეპტოპის აქსესუარები"): ("laptops",A,"No laptop accessories category; filed under Laptops"),
 ("მანქანის აქსესუარები",""): (None,N,"The new tree has no car accessories category"),
 ("მანქანის აქსესუარები","ავტო ელექტრონიკა"): (None,N,"The new tree has no car accessories category"),
 ("მანქანის აქსესუარები","ავტო ჰოლდერები & მტვერსასრუტები"): (None,N,"The new tree has no car accessories category"),
 ("მობილურები",""): ("smartphones",E,None), ("მობილურები","მობილურის ბრენდები"): ("smartphones",E,None), ("მობილურები","უსადენო დამტენები"): ("chargers-cables",E,None),
 ("მობილურები","ყურსასმენები Buds"): ("headphones",E,None), ("მობილურები","დამტენი ადაპტერი"): ("chargers-cables",E,None), ("მობილურები","მობილურის ჩასადებები"): ("phone-cases",E,None),
 ("მობილურები","მობილურის აქსესუარები"): ("phone-cases",A,"Mixed accessories; filed under Phone cases and protection"), ("მობილურები","სმარტ საათები"): ("smartwatches",E,None), ("მობილურები","Power banks"): ("chargers-cables",E,None),
 ("მონიტორები",""): ("monitors",E,None), ("მტვერსასრუტები",""): ("vacuums",E,None), ("პლანშეტები",""): ("tablets",E,None), ("სარეცხი მანქანები",""): ("washing-machines",E,None),
 ("სკუტერები",""): ("bikes",A,"No e-mobility category; filed under Sports › Bicycles and accessories"), ("სკუტერები","ელექტრო სკუტერები"): ("bikes",A,"No e-mobility category; filed under Sports › Bicycles and accessories"),
 ("სკუტერები","ჩაფხუტები & დამცავები"): ("bikes",E,None),
 ("სმარტ საათები",""): ("smartwatches",E,None), ("სმარტ საათები","ბრენდები"): ("smartwatches",E,None), ("სმარტ საათები","საათის სამაჯურები & დამტენები"): ("smartwatches",E,None),
 ("სმარტფონები",""): ("smartphones",E,None), ("ტაბები",""): ("tablets",E,None), ("ტაბები","ბრენდები"): ("tablets",E,None), ("ტაბები","ტაბის ჩასადებები & სტილუსები"): ("tablets",A,"No tablet accessories category; filed under Tablets"),
 ("ტანსაცმელი",""): (None,N,"The new tree has no adult clothing category"), ("ტელევიზორები",""): ("tvs",E,None), ("ფეხსაცმელი",""): (None,N,"The new tree has no footwear category"),
 ("ფოტო & ვიდეო",""): (None,N,"The new tree has no photo / video category"), ("ფოტო & ვიდეო","დრონები & კამერები"): (None,N,"The new tree has no photo / video category"),
 ("ფოტო & ვიდეო","სტაბილიზატორები & აქსესუარები"): (None,N,"The new tree has no photo / video category"),
 ("ყავის აპარატები",""): ("coffee-machines",E,None), ("ყურსასმენები",""): ("headphones",E,None),
 ("ჭკვიანი სახლი",""): ("small-appliances",E,None), ("ჭკვიანი სახლი","მტვერსასრუტები"): ("vacuums",E,None), ("ჭკვიანი სახლი","საყოფაცხოვრებო ჭკვიანი ტექნიკა"): ("small-appliances",E,None),
 ("ჭურჭლის სარეცხი",""): ("dishwashers",E,None), ("ჰაერის გამწმენდი",""): ("heating-cooling",A,"Air purifiers filed under Heating and cooling"),
}
# leaf-level overrides: (main, sub, substring of leaf) -> node
LEAF = [
 ("Beauty","პირადი ჰიგიენა & მოვლა","Braun","shavers-trimmers"),
 ("Gaming","სათამაშო კონსოლები","PlayStation","playstation-xbox"), ("Gaming","სათამაშო კონსოლები","Xbox","playstation-xbox"),
 ("Gaming","გეიმინგ აქსესუარები","Headsets","gaming-headsets"),
 ("აუდიო სისტემა","ყურსასმენები","Gaming","gaming-headsets"),
 ("აუდიო სისტემა","აუდიო ტექნიკა","Soundbar","soundbars"), ("აუდიო სისტემა","აუდიო ტექნიკა","ფირსაკრავები","vinyl"),
 ("აუდიო სისტემა","აქსესუარები","დამაგრძელებლები","ups-power"),
 ("მობილურები","მობილურის აქსესუარები","კაბელები","chargers-cables"), ("მობილურები","მობილურის აქსესუარები","კონექტორები","chargers-cables"),
 ("მობილურები","მობილურის აქსესუარები","მეხსიერების","chargers-cables"), ("მობილურები","მობილურის აქსესუარები","OTG","chargers-cables"),
 ("ლეპტოპები | IT","ბრენდები","ROG","gaming-laptops-pcs"), ("ლეპტოპები | IT","ლეპტოპის აქსესუარები","Type-C","chargers-cables"),
 ("ჭკვიანი სახლი","საყოფაცხოვრებო ჭკვიანი ტექნიკა","Coffee","coffee-machines"), ("ჭკვიანი სახლი","საყოფაცხოვრებო ჭკვიანი ტექნიკა","Hue","lighting"),
]
ws = openpyxl.load_workbook(src)["კატეგორიები"]
out, missing = {}, []
for m, s, l, b, path in list(ws.iter_rows(values_only=True))[1:]:
    if not m: continue
    s = s or ""; l = l or ""
    rule = RULES.get((m, s))
    if not rule: missing.append(path); continue
    node, match, note = rule
    for lm, ls, sub, ov in LEAF:
        if lm == m and ls == s and sub in l: node, match, note = ov, E, None
    assert node is None or node in ids, node
    out[path.strip()] = {"node": node, "match": match, "brand": (b or None), **({"note": note} if note else {})}
assert not missing, missing
json.dump({"source": "Spilo-product-import.xlsx › კატეგორიები", "paths": out}, open(dst, "w"), ensure_ascii=False, indent=1)
from collections import Counter
print(len(out), "paths", Counter(v["match"] for v in out.values()))
