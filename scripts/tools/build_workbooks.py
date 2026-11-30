import json, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment
import os
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
tax=json.load(open(f"{ROOT}/data/taxonomy.json"))["nodes"]
COLS=[("product_category","კატეგორია",44,True),("shop_sku","SKU",14,True),("product_title","პროდუქტის დასახელება",40,True),("product_image","მთავარი ფოტო",36,True),
("product_description","პროდუქტის აღწერა",44,False),("barcode","ბარკოდი",16,False),("model_number","მოდელის ნომერი",16,False),("product_image_1","ფოტო - 1",28,False),
("product_image_2","ფოტო - 2",28,False),("product_image_3","ფოტო - 3",28,False),("product_image_4","ფოტო - 4",28,False),("brand","ბრენდი",14,False),("color","ფერი",12,False),
("model","მოდელი",16,False),("number_of_speeds","სიჩქარეების რაოდენობა",12,False),("size","ფიზიკური ზომა",18,False),("package_contents","კომპლექტაცია",24,False),
("weight","ფიზიკური წონა",12,False),("height","სიმაღლე",10,False),("country_of_manufacture","მწარმოებელი ქვეყანა",16,False),("purchase_price","ასაღები ფასი",12,False),
("retail_price","გასაყიდი ფასი",12,True),("discount_price","ფასდაკლებული ფასი",12,False),("warranty_months","გარანტია (თვე)",12,False),("stock","მარაგი",10,True),
("title_en","დასახელება (EN)",32,False),("description_en","აღწერა (EN)",40,False)]
F=Font(name="Arial",size=10); FB=Font(name="Arial",size=10,bold=True); FK=Font(name="Arial",size=9,color="67657A")
REQ=PatternFill("solid",fgColor="F2C6C2"); OPT=PatternFill("solid",fgColor="F8F0E8"); INP=PatternFill("solid",fgColor="FFFBF6")
thin=Side(style="thin",color="EBE1D8")
def header(ws, n_rows):
    for j,(k,label,w,req) in enumerate(COLS,1):
        c=ws.cell(1,j,label); c.font=FB; c.fill=REQ if req else OPT; c.alignment=Alignment(wrap_text=True,vertical="center")
        c2=ws.cell(2,j,k); c2.font=FK; c2.fill=REQ if req else OPT
        ws.column_dimensions[openpyxl.utils.get_column_letter(j)].width=w
    ws.row_dimensions[1].height=30; ws.freeze_panes="C3"
def add_lists(wb):
    cs=wb.create_sheet("კატეგორიები")
    for j,h in enumerate(["სრული გზა (ამოირჩიე ეს)","Full path (English)","ID","დონე"],1):
        c=cs.cell(1,j,h); c.font=FB; c.fill=OPT
    for i,n in enumerate(tax,2):
        for j,v in enumerate([n["path"]["ka"],n["path"]["en"],n["id"],n["level"]],1): cs.cell(i,j,v).font=F
    for col,w in zip("ABCD",[62,52,22,8]): cs.column_dimensions[col].width=w
    cs.freeze_panes="A2"
    rs=wb.create_sheet("ცნობარი")
    rs["A1"]="გარანტია (თვე)"; rs["A1"].font=FB
    for i,v in enumerate([0,3,6,12,24,36],2): rs.cell(i,1,v).font=F
    return len(tax)+1
def validations(ws, last_cat, rows=1000):
    dv=DataValidation(type="list",formula1=f"'კატეგორიები'!$A$2:$A${last_cat}",allow_blank=True,showErrorMessage=True,
        errorTitle="კატეგორია",error="აირჩიე კატეგორია ჩამონათვალიდან (კატეგორიები ფურცელი).")
    dv.add(f"A3:A{rows}"); ws.add_data_validation(dv)
    dw=DataValidation(type="list",formula1="'ცნობარი'!$A$2:$A$7",allow_blank=True,showErrorMessage=True,error="გარანტია: 0, 3, 6, 12, 24 ან 36 თვე")
    dw.add(f"X3:X{rows}"); ws.add_data_validation(dw)
    for col in "VWU": 
        dn=DataValidation(type="decimal",operator="greaterThanOrEqual",formula1="0",allow_blank=True,showErrorMessage=True,error="ფასი უნდა იყოს რიცხვი")
        dn.add(f"{col}3:{col}{rows}"); ws.add_data_validation(dn)
    ds=DataValidation(type="whole",operator="greaterThanOrEqual",formula1="0",allow_blank=True,showErrorMessage=True,error="მარაგი: მთელი რიცხვი ≥ 0")
    ds.add(f"Y3:Y{rows}"); ws.add_data_validation(ds)

# ── 1. Template ──
wb=openpyxl.Workbook(); ws=wb.active; ws.title="პროდუქტები"
header(ws,1000)
for r in range(3,203):
    for j in range(1,len(COLS)+1): ws.cell(r,j).fill=INP; ws.cell(r,j).font=F
last=add_lists(wb); validations(ws,last)
ins=wb.create_sheet("ინსტრუქცია",0)
lines=[("თბილისი მარკეტი — პროდუქტების იმპორტის შაბლონი",FB),("Tbilisi Market — product import template",FK),("",F),
("როგორ შევავსოთ",FB),
("1. პროდუქტები შეიყვანე ფურცელზე „პროდუქტები“, მე-3 მწკრივიდან. 1-ლი და მე-2 მწკრივი არ შეცვალო.",F),
("2. ვარდისფერი სვეტები სავალდებულოა: კატეგორია, SKU, დასახელება, მთავარი ფოტო, გასაყიდი ფასი, მარაგი.",F),
("3. კატეგორია აირჩიე ჩამონათვალიდან (სრული გზა). მაგ.: ტელეფონები და გაჯეტები › სმარტფონები",F),
("4. ფოტოები — ბმულები (https://…). ფასები ლარში, რიცხვით, ₾ ნიშნის გარეშე.",F),
("5. ფასდაკლებული ფასი უნდა იყოს გასაყიდზე ნაკლები. ცარიელი = ფასდაკლების გარეშე.",F),
("6. გარანტია: 0, 3, 6, 12, 24 ან 36 თვე. ის პროდუქტის მახასიათებლებში ჩაჯდება.",F),
("7. მწარმოებელი ქვეყანა „საქართველო“ → პროდუქტს ავტომატურად დაემატება ნიშანი „დამზადებულია საქართველოში“.",F),
("8. ასაღები ფასი საიტზე არასდროს ჩანს — მხოლოდ შემოწმებისთვისაა (მაგ. თვითღირებულებაზე იაფად გაყიდვა).",F),
("9. ძველი Spilo-ს შაბლონის კატეგორიებიც მიიღება — იმპორტი მათ ახალ ხეში გადაიტანს და ანგარიშში მიუთითებს.",F),
("10. დასახელება (EN) და აღწერა (EN) არასავალდებულოა — ცარიელის შემთხვევაში ინგლისურ ვერსიაზე ქართული ჩანს.",F),
("",F),("მაგალითი (ერთი სწორად შევსებული მწკრივი):",FB)]
for i,(t,f) in enumerate(lines,1):
    c=ins.cell(i,1,t); c.font=f
ex=["ტელეფონები და გაჯეტები › სმარტფონები","SM-S921-128-BK","Samsung Galaxy S24, 128 GB, შავი","https://images.example.ge/s24-black.jpg","6.2 ინჩიანი ეკრანი, Galaxy AI, 50 მპ კამერა.","8806095299853","SM-S921B","","","","","Samsung","შავი","Galaxy S24","","147 × 70.6 × 7.6 მმ","ტელეფონი, USB-C კაბელი","167 გ","","ვიეტნამი",1890,2499,2199,12,15,"Samsung Galaxy S24, 128 GB, Black",""]
r0=len(lines)+1
for j,(k,label,w,req) in enumerate(COLS,1):
    ins.cell(r0,j,label).font=FB; ins.cell(r0,j).fill=REQ if req else OPT
    ins.cell(r0+1,j,ex[j-1]).font=F
ins.column_dimensions["A"].width=44
for j in range(2,len(COLS)+1): ins.column_dimensions[openpyxl.utils.get_column_letter(j)].width=16
wb.active=1
wb.save(f"{ROOT}/templates/tbilisi-market-product-import.xlsx")

# ── 2. Sample products (with deliberate problems) ──
def ean(base12):
    d=[int(x) for x in base12]; s=sum(v*(3 if i%2 else 1) for i,v in enumerate(d)); return base12+str((10-s%10)%10)
U=lambda i:f"https://images.unsplash.com/photo-{i}?auto=format&fit=crop&w=800&q=80"
P="ტელეფონები და გაჯეტები › "; T="ტელევიზორები და აუდიო-ვიდეო › "; H="საყოფაცხოვრებო ტექნიკა › "; G="გეიმინგი › "; I="სახლი და ინტერიერი › "; K="ყველაფერი ბავშვისთვის › "
rows=[
 # category, sku, title, image, desc, barcode, model#, brand, color, model, size, box, weight, country, cost, retail, disc, warr, stock, title_en
 (P+"სმარტფონები","SM-S921-128","Samsung Galaxy S24, 128 GB","1610945265064-0e34e5519bbf","6.2 ინჩიანი Dynamic AMOLED ეკრანი, Galaxy AI და 50 მპ კამერა.",ean("880609529985"),"SM-S921B","Samsung","შავი","Galaxy S24","147 × 70.6 × 7.6 მმ","ტელეფონი, USB-C კაბელი","167 გ","ვიეტნამი",1890,2499,2199,12,15,"Samsung Galaxy S24, 128 GB"),
 (P+"სმარტფონები","XI-RN13P-256","Xiaomi Redmi Note 13 Pro, 256 GB","1598327105666-5b89351aff97","200 მპ კამერა, 120 ჰც AMOLED ეკრანი და 67 ვტ სწრაფი დატენვა.",ean("694108713421"),"23117RA68G","Xiaomi","ლურჯი","Redmi Note 13 Pro","161 × 74 × 8 მმ","ტელეფონი, დამტენი, ქეისი","187 გ","ჩინეთი",720,999,None,12,30,"Xiaomi Redmi Note 13 Pro, 256 GB"),
 (P+"პლანშეტები","AP-IPAD10-64","Apple iPad 10.9\", 64 GB, Wi-Fi","1544244015-0df4b3ffc6b0","Liquid Retina ეკრანი, A14 Bionic ჩიპი და USB-C.",ean("019425320513"),"MPQ03","Apple","ვერცხლისფერი","iPad (10th gen)","248.6 × 179.5 × 7 მმ","პლანშეტი, USB-C კაბელი","477 გ","ჩინეთი",980,1299,None,12,9,"Apple iPad 10.9\", 64 GB, Wi-Fi"),
 (P+"ყურსასმენები","AP-APP2-USBC","Apple AirPods Pro 2 (USB-C)","1600294037681-c80b4cb5b434","ხმაურის აქტიური ჩახშობა, ადაპტური აუდიო და MagSafe ქეისი.",ean("019425345677"),"MTJV3","Apple","თეთრი","AirPods Pro 2","","ყურსასმენები, ქეისი, საცობები (4 ზომა)","50.8 გ","ვიეტნამი",560,749,679,12,22,"Apple AirPods Pro 2 (USB-C)"),
 (P+"დამტენები და კაბელები","AN-PC20K","Anker PowerCore 20000 mAh პაუერბანკი","1609091839311-d5365f9ff1c5","2 USB-A და 1 USB-C პორტი, ტელეფონის 4-5 სრული დატენვა.",ean("084835421920"),"A1363","Anker","შავი","PowerCore 20K","158 × 74 × 19 მმ","პაუერბანკი, კაბელი","356 გ","ჩინეთი",85,129,None,12,40,"Anker PowerCore 20000 mAh power bank"),
 (T+"ტელევიზორები","LG-OLED55C3","LG OLED55C3 55\" 4K Smart TV","1593359677879-a4bb92f829d1","OLED ეკრანი, α9 Gen6 პროცესორი, webOS და 120 ჰც გეიმინგისთვის.",ean("880608776532"),"OLED55C34LA","LG","შავი","OLED evo C3","1222 × 703 × 46 მმ","ტელევიზორი, პულტი, სადგამი","18.9 კგ","პოლონეთი",3300,4299,3899,24,4,"LG OLED55C3 55\" 4K Smart TV"),
 (T+"საუნდბარები","SM-HWQ600C","Samsung HW-Q600C საუნდბარი 3.1.2","1545454675-3531b543be5d","Dolby Atmos, უსადენო საბვუფერი და Q-Symphony.",ean("880609593420"),"HW-Q600C","Samsung","შავი","HW-Q600C","980 × 60 × 104 მმ","საუნდბარი, საბვუფერი, პულტი","3.2 კგ","მექსიკა",640,899,None,24,6,"Samsung HW-Q600C 3.1.2 soundbar"),
 (H+"მცირე საყოფაცხოვრებო ტექნიკა › მტვერსასრუტები","DY-V15-DET","Dyson V15 Detect უსადენო მტვერსასრუტი","1558317374-067fb5f30001","ლაზერული მტვრის აღმოჩენა, 60 წუთი მუშაობა და LCD ეკრანი.",ean("504410211839"),"SV22","Dyson","ყვითელი","V15 Detect","1263 × 250 × 261 მმ","მტვერსასრუტი, 4 საქშენი, დამტენი","3.1 კგ","მალაიზია",1650,2399,2199,24,5,"Dyson V15 Detect cordless vacuum"),
 (H+"მცირე საყოფაცხოვრებო ტექნიკა › უთოები","PH-DST7030","Philips 7000 Series ორთქლის უთო","1489274495757-95c7c837b101","2800 ვტ, 55 გ/წთ ორთქლი და SteamGlide Elite ძირი.",ean("871010394201"),"DST7030/20","Philips","იისფერი","7000 Series","","უთო","1.5 კგ","ინდონეზია",170,249,None,24,18,"Philips 7000 Series steam iron"),
 (H+"მსხვილი საყოფაცხოვრებო ტექნიკა › ჭურჭლის სარეცხი მანქანები","BO-SMS4HTI45","Bosch Serie 4 ჭურჭლის სარეცხი მანქანა","1581622558663-b2e33377dfb2","13 კომპლექტი, A++ ენერგოკლასი და Home Connect.",ean("424200269351"),"SMS4HTI45E","Bosch","ვერცხლისფერი","Serie 4","845 × 600 × 600 მმ","მანქანა, შლანგები","46 კგ","გერმანია",1450,1999,None,24,3,"Bosch Serie 4 dishwasher"),
 (G+"PlayStation / Xbox","SO-PS5-SLIM","Sony PlayStation 5 Slim, 1 TB","1606813907291-d86efa9b94db","1 TB SSD, Blu-ray დისკის წამკითხველი და DualSense კონტროლერი.",ean("071171954253"),"CFI-2016","Sony","თეთრი","PS5 Slim","358 × 96 × 216 მმ","კონსოლი, DualSense, HDMI, კაბელები","3.2 კგ","ჩინეთი",1350,1799,None,12,7,"Sony PlayStation 5 Slim, 1 TB"),
 (G+"კლავიატურები და მაუსები","LO-G502X","Logitech G502 X გეიმინგ მაუსი","1527864550417-7fd91fc51a46","LIGHTFORCE ჰიბრიდული ღილაკები, 25K სენსორი და 13 პროგრამირებადი ღილაკი.",ean("509992041210"),"910-006138","Logitech","შავი","G502 X","131 × 41 × 79 მმ","მაუსი","89 გ","ჩინეთი",120,189,169,24,25,"Logitech G502 X gaming mouse"),
 # Made in Georgia
 (I+"სახლის დეკორი","GE-VASE-TERRA","ხელნაკეთი კერამიკული ლარნაკი, თერაკოტა","1578500494198-246f612d3b3d","თბილისის სახელოსნოში ჩამოსხმული და გამოწვული, 28 სმ.","","","Tiflis Ceramics","თერაკოტა","","Ø 14 × 28 სმ","ლარნაკი","1.1 კგ","საქართველო",48,120,None,0,12,"Handmade ceramic vase, terracotta"),
 (I+"სამზარეულოს აქსესუარები","GE-BOARD-WAL","კაკლის ხის საჭრელი დაფა","1594226801341-41427b4e5c22","მთლიანი კაკლის ხე, ზეთით დამუშავებული. დამზადებულია კახეთში.","","","Kakheti Wood","ნატურალური","","40 × 25 × 2.5 სმ","დაფა","1.4 კგ","საქართველო",30,65,None,0,20,"Walnut cutting board"),
 (K+"სათამაშოები","GE-BLOCKS-48","ხის კუბიკები ქართული ანბანით, 48 ც","1596461404969-9ae70f2830c1","ბუნებრივი წიფელი, არატოქსიკური საღებავი. 2+ ასაკისთვის.","","","Anbani Toys","მრავალფერადი","","4 × 4 სმ თითო","48 კუბიკი, ტომარა","1.2 კგ","საქართველო",35,79,69,0,16,"Wooden blocks with the Georgian alphabet, 48 pcs"),
 # Old Spilo paths: mapped automatically, brand left blank on purpose
 ("ჭკვიანი სახლი › საყოფაცხოვრებო ჭკვიანი ტექნიკა › Philips Hue Smart Lighting","PH-HUE-E27-3","Philips Hue White & Color E27, სასტარტო ნაკრები","1550989460-0adf9ea622e2","3 ჭკვიანი ნათურა და Bridge, 16 მილიონი ფერი.",ean("871951429134"),"929002468804","","","Hue Starter Kit","","3 ნათურა, Hue Bridge","","ჩინეთი",310,449,None,24,8,"Philips Hue White & Color E27 starter kit"),
 ("მობილურები › ყურსასმენები Buds › Galaxy Buds","SM-BUDS3PRO","Samsung Galaxy Buds3 Pro","1590658268037-6bf12165a8df","ხმაურის ინტელექტუალური ჩახშობა და 24-ბიტიანი Hi-Fi ხმა.",ean("880609612345"),"SM-R630","","ვერცხლისფერი","Galaxy Buds3 Pro","","ყურსასმენები, ქეისი, საცობები","5.4 გ","ვიეტნამი",420,599,529,12,14,"Samsung Galaxy Buds3 Pro"),
 ("სკუტერები › ელექტრო სკუტერები › Xiaomi Electric Scooter 4 Pro","XI-SCOOT4PRO","Xiaomi Electric Scooter 4 Pro","1604868189265-219ba7bf7ea3","55 კმ სვლა ერთ დატენვაზე, 25 კმ/სთ და 10\" საბურავები.",ean("694108716510"),"DDHBC14NEB","","შავი","Scooter 4 Pro","1150 × 478 × 1240 მმ","სკუტერი, დამტენი","17 კგ","ჩინეთი",1300,1199,None,12,4,"Xiaomi Electric Scooter 4 Pro"),
 # Deliberately broken rows → show up in the import report
 ("ფოტო & ვიდეო › დრონები & კამერები › DJI Neo, Mini 4 Pro & Air 3","DJ-MINI4PRO","DJI Mini 4 Pro დრონი","1473968512647-3e447244af8f","4K/60fps HDR, 34 წუთი ფრენა.",ean("690629813424"),"MT4MFVD","DJI","ნაცრისფერი","Mini 4 Pro","","","249 გ","ჩინეთი",2200,2999,None,12,3,""),
 (P+"სმარტ საათები","AP-AWS9-41","Apple Watch Series 9, 41 მმ","1546868871-7041f2a55e12","S9 ჩიპი, ორმაგი შეხების ჟესტი.","12345678","MR8T3","Apple","შავი","Series 9","","","32 გ","ვიეტნამი",950,1199,1299,18,6,""),
 (T+"პროექტორები","XG-HALO-PLUS","XGIMI Halo+ პორტატული პროექტორი","","1080p, 700 ANSI ლუმენი, Android TV.","","Halo+","XGIMI","","","","","1.6 კგ","ჩინეთი",1500,2099,None,12,2,""),
 (P+"სმარტფონები","SM-S921-128","Samsung Galaxy S24, 128 GB (დუბლიკატი)","1610945265064-0e34e5519bbf","","","","Samsung","","","","","","",1890,2499,None,12,5,""),
]
wb=openpyxl.Workbook(); ws=wb.active; ws.title="პროდუქტები"; header(ws,len(rows)+2)
keys=[c[0] for c in COLS]
for i,r in enumerate(rows,3):
    cat,sku,title,img,desc,bc,mn,brand,color,model,size,box,wt,country,cost,retail,disc,warr,stock,ten=r
    vals={"product_category":cat,"shop_sku":sku,"product_title":title,"product_image":U(img) if img else "","product_description":desc,"barcode":bc,"model_number":mn,
          "brand":brand,"color":color,"model":model,"size":size,"package_contents":box,"weight":wt,"country_of_manufacture":country,"purchase_price":cost,
          "retail_price":retail,"discount_price":disc,"warranty_months":warr,"stock":stock,"title_en":ten}
    for j,k in enumerate(keys,1):
        v=vals.get(k); c=ws.cell(i,j,v if v not in ("",None) else None); c.font=F
last=add_lists(wb); validations(ws,last,len(rows)+2)
wb.save(f"{ROOT}/sample/sample-products.xlsx"); print("rows",len(rows))
