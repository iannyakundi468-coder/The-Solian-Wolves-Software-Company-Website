"""Regenerates the industry pages, the tag list on the Industries view, sitemap.xml and robots.txt.
Edit GROUPS below, then run:  python3 scripts/build_industries.py   (from the project root)"""
import re, sys, pathlib, html, json
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from industry_content import ENRICHED, KENYA_H
ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
DOMAIN = "https://solianwolves.com"

# (group, intro, ERP modules, [(industry, "need 1|need 2|need 3"), ...])
GROUPS = [
("Retail","Retail runs on accurate stock, fast tills and repeat customers. We build systems that keep every shelf, sale and supplier order in step.",
 ["Sales and invoicing","Inventory and procurement","Customer management","Reports and dashboards"],[
 ("Book store","Stock tracking by title, author and supplier|Point of sale with M-Pesa and card payments|Reorder alerts and supplier purchase orders"),
 ("Clothing store","Stock by size, colour and style|Point of sale with customer loyalty records|Sales reports by branch, product and season"),
 ("Furniture store","Showroom stock and made-to-order tracking|Quotes, deposits and delivery scheduling|Supplier orders and customer payment plans"),
 ("Grocery store","Fast point of sale with barcode scanning|Stock levels with expiry date tracking|Supplier orders and daily sales reports"),
 ("Hardware store","Large product catalogues with unit conversions|Credit accounts for regular contractors|Stock alerts and supplier purchase orders"),
 ("Toy store","Stock by age group and category|Point of sale and seasonal promotions|Gift cards and customer records")]),
("Food and hospitality","Busy kitchens, bars and front desks need software that keeps up. We build systems that connect orders, stock, staff and payments.",
 ["Sales and invoicing","Inventory and procurement","HR and payroll","Reports and dashboards"],[
 ("Bar and pub","Tab and table management at the counter|Drinks stock counts with wastage tracking|M-Pesa payments and end-of-day cash reports"),
 ("Restaurant","Table orders sent straight to the kitchen|Recipe costing and ingredient stock|Reservations, billing and daily takings"),
 ("Fast food","Quick order entry and kitchen display|Combo and promotion pricing|Multi-branch sales and stock reports"),
 ("Guest house","Room bookings and an availability calendar|Guest records, invoicing and payments|Housekeeping tasks and room status"),
 ("Beverage distributor","Route sales and van stock tracking|Customer credit limits and statements|Returnable bottle and crate tracking"),
 ("Hotel","Reservations, check-in and check-out|Room, restaurant and bar billing in one place|Housekeeping, staff rosters and reports")]),
("Real estate","Property work involves many clients, contracts and payments at once. We build systems that keep every unit, tenant and project on track.",
 ["Finance and accounting","Customer management","Projects and tasks","Approvals and documents"],[
 ("Real estate agency","Property listings and enquiry tracking|Client follow-ups and viewing schedules|Commission tracking and agent reports"),
 ("Architecture firm","Project timelines, tasks and time tracking|Client approvals and document versions|Invoicing by project stage"),
 ("Construction","Project budgets against actual costs|Materials ordering and site stock|Subcontractor payments and progress reports"),
 ("Property management","Tenant records, leases and rent invoices|M-Pesa rent collection and arrears tracking|Maintenance requests and landlord statements"),
 ("Gardening","Job scheduling and crew assignments|Quotes, invoices and recurring contracts|Plant and materials stock"),
 ("Property owner association","Member records and service charge billing|Payment tracking with SMS reminders|Meeting notices, minutes and resident notices")]),
("Consulting","Professional firms sell time and trust. We build systems that track client work, billable hours and documents without the paperwork.",
 ["Projects and tasks","Finance and accounting","Customer management","Approvals and documents"],[
 ("Accounting firm","Client files and deadline tracking|Time sheets and billing|Document requests and approvals"),
 ("Marketing agency","Campaign projects and task boards|Time tracking and client invoicing|Client reporting dashboards"),
 ("Law firm","Case files and deadline reminders|Time recording and client billing|Document storage with access control"),
 ("Talent acquisition","Candidate database and pipeline stages|Client job orders and placements|Interview scheduling and fee invoicing"),
 ("Audit and certification","Audit schedules and assignments|Findings, evidence and report templates|Client records and certificate tracking")]),
("Manufacturing","Production depends on knowing what you have, what it costs and what is due. We build systems that follow materials from supplier to customer.",
 ["Inventory and procurement","Projects and tasks","Finance and accounting","Reports and dashboards"],[
 ("Textile manufacturing","Raw material and finished goods stock|Production orders and work in progress|Costing per product and order"),
 ("Metal fabrication","Job quotes and production scheduling|Material offcuts and stock tracking|Costing, invoicing and delivery notes"),
 ("Furniture manufacturing","Custom order tracking from quote to delivery|Bills of materials and workshop stock|Costing and customer deposits"),
 ("Food production","Batch and ingredient tracking|Production planning and wastage records|Expiry dates and distributor orders"),
 ("Brewery","Batch records and ingredient stock|Packaging, kegs and returnables|Distributor sales and tax reports"),
 ("Corporate gifts","Product catalogue and custom order quotes|Branding job tracking with proofs|Delivery scheduling and invoicing")]),
("Health and fitness","Appointments, memberships and stock all need to run smoothly. We build systems that keep customers coming back and records in order.",
 ["Customer management","Sales and invoicing","Inventory and procurement","HR and payroll"],[
 ("Sports facilities","Facility and pitch bookings|Memberships and recurring payments|Event scheduling and equipment tracking"),
 ("Eyewear store","Customer visit and prescription records|Frame and lens stock|Orders, payments and SMS pick-up reminders"),
 ("Fitness center","Memberships with renewal reminders|Class schedules and attendance|Payments, access and trainer records"),
 ("Personal trainer","Client programmes and progress tracking|Session booking with SMS reminders|Package sales and payments"),
 ("Pharmacy","Medicine stock with batch and expiry tracking|Point of sale and customer records|Supplier orders and low-stock alerts"),
 ("Hair salon","Appointment booking with SMS reminders|Stylist schedules and commission tracking|Product stock and point of sale")]),
("Trades","Service businesses win on quick quotes and reliable follow-up. We build systems that organise jobs, crews, parts and payments.",
 ["Projects and tasks","Sales and invoicing","Inventory and procurement","Customer management"],[
 ("Handyman","Job requests, quotes and scheduling|Invoices and M-Pesa payments|Customer history and follow-ups"),
 ("IT hardware and support","Support tickets and service history|Parts and equipment stock|Service contracts and recurring invoices"),
 ("Solar energy systems","Site surveys, quotes and installations|Equipment stock and serial numbers|Warranty tracking and maintenance visits"),
 ("Electronics store","Stock with serial numbers and warranties|Point of sale, repairs and trade-ins|Supplier orders and sales reports"),
 ("Cleaning services","Crew schedules and job assignments|Recurring contracts and invoicing|Supplies stock and quality checklists"),
 ("HVAC services","Service calls, dispatch and technician schedules|Maintenance contracts and reminders|Parts stock and job costing")]),
("Others","Every organisation has its own way of working. We build systems that fit it, instead of forcing you into someone else’s.",
 ["Customer management","Finance and accounting","Projects and tasks","Reports and dashboards"],[
 ("Nonprofit organization","Donor and member records|Grant and project budget tracking|Reports for funders and board meetings"),
 ("Environmental agency","Field data collection and project records|Permits, inspections and follow-up|Reports and dashboards for stakeholders"),
 ("Billboard rental","Site inventory and an availability calendar|Client contracts and campaign dates|Rental invoicing and renewals"),
 ("Photography","Bookings and shoot schedules|Quotes, deposits and invoices|Client galleries and delivery tracking"),
 ("Bike shop","Bike and parts stock|Repair jobs and workshop scheduling|Rentals, sales and customer records"),
 ("Software reseller","Licence and subscription tracking|Customer accounts and renewals|Quotes, orders and support tickets")]),
]
slug = lambda n: re.sub(r"[^a-z0-9]+","-",n.lower()).strip("-")
e = html.escape
NAV = ''.join(f'<a href="{h}"{" class=on" if h=="/industries/" else ""}>{l}</a>' for h,l in
      [("/","Home"),("/about/","About"),("/services/","Services"),("/industries/","Industries"),("/team/","Team"),("/blog/","Blog"),("/contact/","Contact")])


# Banner artwork per group: simple line illustrations drawn to match the site (colours follow the page theme).
# To use a real photo for an industry instead, save it as public/images/industries/<page-slug>.jpg and rerun this script.
GLYPHS = {
"Retail": '<path class="g" d="M385 112 L405 72 H555 L575 112 Z"/><path class="ga" d="M385 112 q18 20 36 0 q18 20 36 0 q18 20 36 0 q18 20 36 0 q18 20 36 0"/><rect class="g" x="395" y="132" width="170" height="92" rx="4"/><rect class="g" x="450" y="160" width="60" height="64"/><rect class="g" x="410" y="150" width="28" height="28"/><rect class="g" x="522" y="150" width="28" height="28"/>',
"Food and hospitality": '<circle class="g" cx="480" cy="150" r="72"/><circle class="ga" cx="480" cy="150" r="44"/><path class="g" d="M378 82 V222 M366 82 V120 q0 14 12 14 q12 0 12 -14 V82"/><path class="g" d="M584 82 q28 20 0 76 V222"/>',
"Real estate": '<path class="g" d="M385 165 L480 85 L575 165"/><rect class="g" x="410" y="165" width="140" height="62"/><rect class="ga" x="462" y="188" width="36" height="39"/><path class="g" d="M530 112 V84 H552 V130"/><rect class="g" x="425" y="180" width="22" height="22"/><rect class="g" x="513" y="180" width="22" height="22" opacity="0"/>',
"Consulting": '<rect class="g" x="385" y="112" width="190" height="112" rx="12"/><path class="g" d="M440 112 V96 a12 12 0 0 1 12 -12 H508 a12 12 0 0 1 12 12 V112"/><path class="ga" d="M385 166 H575"/><rect class="ga" x="468" y="156" width="24" height="22" rx="4"/>',
"Manufacturing": '<circle class="g" cx="480" cy="150" r="48"/><circle class="ga" cx="480" cy="150" r="18"/><g class="g"><path d="M480 82 V102"/><path d="M480 198 V218"/><path d="M412 150 H432"/><path d="M528 150 H548"/><path d="M432 102 L446 116"/><path d="M514 184 L528 198"/><path d="M528 102 L514 116"/><path d="M446 184 L432 198"/></g>',
"Health and fitness": '<path class="g" d="M480 226 C392 168 388 102 436 98 C458 96 476 110 480 126 C484 110 502 96 524 98 C572 102 568 168 480 226 Z"/><path class="ga" d="M340 160 H436 l16 -32 26 70 20 -42 14 4 H620"/>',
"Trades": '<g transform="rotate(40 480 150)"><rect class="g" x="470" y="104" width="20" height="124" rx="10"/><circle class="g" cx="480" cy="90" r="26"/><path class="g" d="M470 70 V86 H490 V70"/></g><g transform="rotate(-40 480 150)"><rect class="ga" x="472" y="86" width="16" height="142" rx="6"/><rect class="g" x="464" y="188" width="32" height="40" rx="8"/></g>',
"Others": '<rect class="g" x="400" y="80" width="70" height="70" rx="14"/><rect class="ga" x="490" y="80" width="70" height="70" rx="14"/><rect class="g" x="400" y="170" width="70" height="70" rx="14"/><rect class="g" x="490" y="170" width="70" height="70" rx="14"/>',
}

# Photo details for pages that use a real photo: page slug -> (alt text, photographer)
PHOTOS = {
"software-reseller": ("A pair of glasses in front of computer monitors showing code and editing software", None),
"bike-shop": ("A bike shop with bicycles on the floor, wheels hung from the ceiling and accessories on a brick wall", None),
"photography": ("A photographer's camera caught in mid-air above an open hand in an autumn forest", "Reinhart Julian"),
"billboard-rental": ("A large blank digital billboard on a steel frame against a blue sky", None),
"environmental-agency": ("Gloved hands holding a globe with a green seedling growing from the top", None),
"nonprofit-organization": ("Volunteers wearing masks and gloves unloading boxes of fresh fruit from a truck", "Joel Muniz"),
"hvac-services": ("Air conditioning units and metal ventilation ducting on a brick building wall", None),
"cleaning-services": ("A yellow rubber-gloved hand scrubbing a wet floor with a cloth and foam", None),
"electronics-store": ("A shopkeeper behind a crowded counter of electronic parts, wires and kits", None),
"solar-energy-systems": ("Solar panels covering a curved roof with city buildings and a train behind", None),
"handyman": ("A worker in a hard hat and gloves fixing an electrical box on a wall", None),
"hair-salon": ("A smiling stylist holding up scissors in a bright hair salon", None),
"pharmacy": ("A pharmacist showing a customer a prescription bottle at a pharmacy counter", "National Cancer Institute"),
"personal-trainer": ("A trainer spotting a client doing a bench press in a gym", None),
"fitness-center": ("A dimly lit gym with benches, dumbbells and a motivational sign on a pillar", None),
"eyewear-store": ("A wall of sunglasses displayed on racks in an eyewear shop", None),
"sports-facilities": ("An empty stadium with a freshly cut pitch and covered stands", None),
"corporate-gifts": ("Rows of black gift boxes tied with blue patterned ribbon bows", None),
"brewery": ("Stainless steel brewing tanks above a restaurant seating area", None),
"food-production": ("Two workers in white lifting cheese curd from a large copper vat in a dairy", None),
"beverage-distributor": ("A tall glass of iced drink with lime and mint on a wooden board", None),
"fast-food": ("A sliced chicken and pineapple pizza on a wooden board", None),
"hotel": ("A hotel swimming pool beside the sea with sun loungers on a wooden deck", None),
"guest-house": ("A neatly made bed with patterned cushions and a lit lamp on a bedside table", None),
"furniture-manufacturing": ("A craftsman carving an ornate wooden bed headboard in a workshop", None),
"metal-fabrication": ("A worker measuring a metal frame with a tape measure in a fabrication workshop", None),
"textile-manufacturing": ("Long rows of thread spools on a spinning machine in a textile factory", None),
"audit-and-certification": ("A calculator and magnifying glass beside a printed chart with gear icons", None),
"law-firm": ("A bronze statue of Lady Justice holding up a pair of scales", None),
"talent-acquisition": ("Chess pieces next to wooden blocks that spell the word team", None),
"marketing-agency": ("A marketer on the phone at a laptop in an open-plan office with a diagram on the wall behind", None),
"accounting-firm": ("A calculator on printed financial charts on an office desk", None),
"property-owner-association": ("White house and key icons on a blue background with a hand pointing at them", None),
"gardening": ("Water pouring from a watering can onto young vegetable plants", None),
"property-management": ("A person holding a small model house while using a calculator at a desk", None),
"construction": ("Two construction workers in hard hats tying reinforcement steel on a building site", None),
"architecture-firm": ("Upward view of a curved modern skyscraper in black and white", None),
"real-estate-agency": ("A small model house with a set of house keys on a wooden table", None),
"toy-store": ("A shop window crowded with vintage tin toys, robots and wooden dolls", "George Filippopoulos"),
"hardware-store": ("Tall wooden shelves of boxed screws and bolts with bamboo ladders leaning against them", "Artem Korolev"),
"grocery-store": ("Rows of fresh vegetables stacked in crates on supermarket shelves", "NRD"),
"furniture-store": ("A furniture showroom with sofas and armchairs laid out on the floor", "Remuel"),
"book-store": ("Shelves of colourful books displayed face-out in a bright independent bookshop", "Madeline Liu"),
"clothing-store": ("A clothing boutique with a lit mirror, shoes and racks of clothes", "Tasha Kostyuk"),
}

def banner(group, name, sl):
    photo = PUB / "images" / "industries" / f"{sl}.jpg"
    if photo.exists():
        alt = PHOTOS.get(sl, (name,))[0]
        return f'<figure class="sec" style="margin-top:40px"><img class="photo" src="/images/industries/{sl}.jpg" alt="{e(alt)}" width="1600" height="667"></figure>'
    return (f'<figure class="sec" style="margin-top:40px"><svg class="dash banner" viewBox="0 0 960 300" role="img" aria-label="Illustration for {e(name.lower())} software">'
            f'<rect class="c" width="960" height="300" rx="20"/><circle class="gf" cx="480" cy="150" r="128"/>{GLYPHS[group]}</svg></figure>')

def page(group, intro, mods, name, needs):
    sl = slug(name); others = [n for n,_ in next(g for g in GROUPS if g[0]==group)[3] if n!=name]
    desc = f"Custom {name.lower()} software from The Solian Wolves: {needs[0][0].lower()+needs[0][1:]}, {needs[1][0].lower()+needs[1][1:]} and more. Request a quote."
    url = f"{DOMAIN}/industries/{sl}/"
    ld = json.dumps({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":DOMAIN+"/"},{"@type":"ListItem","position":2,"name":"Industries","item":DOMAIN+"/industries/"},{"@type":"ListItem","position":3,"name":name,"item":url}]}, ensure_ascii=False)
    rich = ENRICHED.get(sl)
    title = rich["title"] if rich else f"{name} software | The Solian Wolves"
    if rich: desc = rich["desc"]
    robots = "" if rich else '<meta name="robots" content="noindex, follow">\n'
    if rich:
        cards = lambda items: "".join(f'<div class="card"><h3>{e(h)}</h3><p>{e(t)}</p></div>' for h, t in items)
        faq = "".join(f'<h3 style="margin:28px 0 8px">{e(q)}</h3><p style="margin:0">{e(a)}</p>' for q, a in rich["faq"])
        content = f'''<h1 style="margin-top:16px">{e(rich["h1"])}</h1>
<p style="margin:24px 0 0;color:var(--mut);font-size:1.15rem">{e(rich["intro"])}</p>
{banner(group, name, sl)}
<div class="sec" style="margin-top:56px"><h2>The problems we solve</h2><div class="grid">{cards(rich["problems"])}</div></div>
<div class="sec" style="margin-top:56px"><h2>What the system does</h2><div class="grid">{cards(rich["features"])}</div></div>
<div class="sec" style="margin-top:56px"><h2>A typical day with the system</h2><p>{e(rich["day"])}</p></div>
<div class="sec" style="margin-top:56px"><h2>{e(KENYA_H)}</h2><p>{e(rich["kenya"])}</p></div>
<div class="sec" style="margin-top:56px"><h2>Common questions</h2>{faq}</div>'''
    else:
        content = f'''<h1 style="margin-top:16px">{e(name)} software</h1>
<p style="margin:24px 0 0;color:var(--mut);font-size:1.15rem">{intro}</p>
{banner(group, name, sl)}
<div class="sec" style="margin-top:56px"><h2>What we can build for you</h2>
<div class="grid">{''.join(f'<div class="card"><h3>{e(n)}</h3></div>' for n in needs)}</div></div>
'''
    credit = f'<span class="note" style="width:100%">Photo by {PHOTOS[sl][1]} on Unsplash.</span>\n' if sl in PHOTOS and PHOTOS[sl][1] else ''
    return f'''<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{robots}
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Solian Wolves">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{DOMAIN}/images/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<link rel="icon" href="/images/logo-square.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Montserrat:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<style>:root{{--fg:#000;--mut:#222}}</style>
</head>
<body>
<header><div class="wrap">
<a class="brand" href="/"><img class="logo" src="/images/logo.png" alt="" width="36" height="36">The Solian Wolves</a>
<nav aria-label="Main">{NAV}</nav>
</div></header>
<main><section class="view on"><div class="wrap">
<p class="note"><a href="/industries/">All industries</a> &rsaquo; {e(group)}</p>
{content}
<div class="sec" style="margin-top:56px"><h2>ERP modules that fit</h2>
<div class="tags">{''.join(f'<span>{m}</span>' for m in mods)}</div>
<p style="margin-top:16px"><a href="/services/">See all services and modules</a></p></div>
<div class="sec" style="margin-top:56px"><h2>Other {e(group.lower())} businesses</h2>
<div class="tags">{''.join(f'<a href="/industries/{slug(o)}/">{e(o)}</a>' for o in others)}</div></div>
<div class="cta"><h2>Let’s build it around how you work</h2><p>Tell us how you work today and what slows you down. We will reply with a clear plan and quote.</p><a class="btn" href="/contact/">Request a quote</a></div>
</div></section></main>
<footer><div class="wrap">
<span>© <span id="yr"></span> The Solian Wolves Software Company Limited</span>
<span><a href="https://www.youtube.com/channel/UClyT5TV0p11sMI9sBcDLADA" rel="noopener">YouTube</a><a href="https://www.threads.com/@thesolianwolves" rel="noopener">Threads</a><a href="https://www.instagram.com/thesolianwolves/" rel="noopener">Instagram</a></span>
{credit}</div></footer>
<script>document.getElementById("yr").textContent=new Date().getFullYear();</script>
</body>
</html>
'''

urls=[DOMAIN+"/"]+[f"{DOMAIN}/{p}/" for p in ("about","services","industries","team","contact")]
for group,intro,mods,items in GROUPS:
    for name,needs in items:
        d=PUB/"industries"/slug(name); d.mkdir(parents=True,exist_ok=True)
        (d/"index.html").write_text(page(group,intro,mods,name,needs.split("|")),encoding="utf-8")
        if slug(name) in ENRICHED: urls.append(f"{DOMAIN}/industries/{slug(name)}/")

rows=''.join(f'<div class="ind"><h3>{e(g)}</h3><div class="tags">'+''.join(f'<a href="/industries/{slug(n)}/">{e(n)}</a>' for n,_ in items)+'</div></div>\n' for g,_,_,items in GROUPS)
idx=PUB/"industries"/"index.html"; s=idx.read_text(encoding="utf-8")
s=re.sub(r"<!--IND-START-->.*?<!--IND-END-->",lambda m:"<!--IND-START-->\n<div class=\"indlist\">\n"+rows+"</div>\n<!--IND-END-->",s,flags=re.S)
idx.write_text(s,encoding="utf-8")
import json as _j
(ROOT/"functions"/"_lib").mkdir(parents=True,exist_ok=True)
paths=[u[len(DOMAIN):] for u in urls]
(ROOT/"functions"/"_lib"/"static-urls.js").write_text("// Generated by scripts/build_industries.py. Do not edit by hand.\nexport default "+_j.dumps(paths,indent=1)+";\n")
(PUB/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {DOMAIN}/sitemap.xml\n")
print(len(urls)-1,"industry pages written")
