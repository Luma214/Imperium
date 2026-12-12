# Imperium: Zrod Ríše – plán

Webová stratégia (štýl Stronghold / Age of Empires 3) pre iPhone, GitHub Pages, uloženie v localStorage. Michal riadi a testuje, Claude píše kód.

## Názvy
- Hra: **Imperium: Zrod Ríše**
- Režimy: **Dobyvateľ** (skirmish proti botom), **Vek bez konca** (nekonečný svet, boti obchodujú, spojenectvá, vojny, vznik nových civilizácií)
- Menu: Pokračovať, Dobyvateľ, Vek bez konca, Panovník (profil), Kronika činov (achievementy), Nastavenia
- Levely = šľachtické tituly: Sedliak → Panoš → Rytier → Barón → Gróf → Vojvoda → Kráľ → Cisár (každý I–III), XP za suroviny, stavby, jednotky, výhry

## Grafika
- Izometrický pohľad 2:1 ako Stronghold, sprity v `assets/` (z Gemini, pozadie odstránené, PNG s priehľadnosťou)
- Osadník má bielu tuniku → v kóde prefarbiť na farbu hráča; vlajky dokresliť kódom
- Animácie kódom (pohyb, kývanie nástroja) zo 4 póz: vil_stand, vil_walk, vil_chop, vil_carry

## Assets
oak1-3, pine1-3, stone1-3, gold1-3, berry1-3, grass1-4 (izometrické dlaždice), towncenter, house1-2, farm, barracks, market, tower_wood, tower_stone, vil_*, ic_food/wood/stone/gold/house/farm/tc/vil (ikonky). Od v0.5e1: mill, ic_mill. Nepoužité zatiaľ: barracks, market, tower_wood, tower_stone (zamknuté v menu stavieb). Použité od v0.5b/c: deer_*, cow_*, sheep_*, pen, ic_pen, ic_meat, wolf_*, bear_*, exp_*, ic_exp, treasure1–4.

## Cieľ
Všetky funkcie Age of Empires 3 DE na mobile (nie grafika ani animácie, ale funkcie), so súčasnou grafikou. Pomaly, ale isto a poriadne.

## Pravidlá hry (rozhodnuté 11. 12. 2026)
- Základ sú **pravidlá Age of Empires 3 DE**: hospodárstvo (bez nosenia, rýchlosti zberu z AoE3), budovy, jednotky, vylepšenia, veky. Hra je vyváženejšia podľa AoE3 (osadník 100 jedla, 25 s).
- Kombinujeme so staršou hrou (AoE2 / Stronghold), aby bola svojská:
  - **kameň ostáva** – na stavby, predaj na trhu a hradby
  - **železo** pribudne neskôr – na bojovníkov; bane budú rýchlejšie vyrábať rudu (železo, zlato)
  - **farma** = pšenica, **mlyn** = chlieb (výrobný reťazec, mlyn potrebuje obrázok z Gemini)
- **Hmla vojny**: mapa je na začiatku čierna, odkrýva sa okolo jednotiek a budov, inak zašedená (vek 1, časť C).
- **Bot**: 5 obtiažností – najľahší, ľahký, stredný, ťažký, najťažší (ľahší = pomalší, robí menej naraz). **Tabuľka kráľovstiev** – každý bot má slovenský názov inšpirovaný civilizáciami AoE3, vek, skóre, obyvatelia (vek 1, časť E).
- Domovské mesto a zásielky (karty) – zatiaľ nie.

## Pravidlá práce
- Kód rozdelený na menšie súbory, opravy len v dotknutom súbore. Pred každým krokom najprv presný plán, potom kód.
- Po každej hotovej časti test v prehliadači, commit + push na main. Michal testuje na luma214.github.io/imperium a posiela spätnú väzbu naraz v jednom zozname.
- **Nič sa nekreslí kódom namiesto obrázkov.** Pred krokom, ktorý potrebuje novú grafiku, dať Michalovi presné názvy súborov a prompty pre Gemini (štýl Stronghold 2001 / AoE2, izometria 2:1, magenta #FF00FF pozadie, postavy otočené doprava, biela tunika na prefarbenie). Kód až keď sú obrázky v assets/.

## Postup – hra sa robí po vekoch
Každý vek sa **úplne dokončí** (hospodárstvo, budovy, vylepšenia, bot) a až potom sa ide na ďalší. Vek sa delí na časti (A, B, C…), po každej časti test, commit + push a zoznam, čo má Michal otestovať.

### Hotový základ
- ✅ **v0.2 Nový základ** (11. 12. 2026) – izometrická mapa so spritmi, menu, profil Panovník, Kronika činov, panel výberu ako v AoE, zber a stavba, hľadanie cesty.
- ✅ **v0.2.1** – tlačidlá +, −, ⌂, plynulá chôdza, dojazd mapy.
- ✅ **v0.4 Oprava základu + nová mapa** – výber budovy osadníkom, stavajú len vybraní a vrátia sa k práci, mapy 64/96/144/216, strom 400 dreva, kríky 200 jedla, nekonečné lomy a bane (pri hráčovi 1 lom + 2 bane), minimapa, rýchlejšie hľadanie cesty.

### 1. Objaviteľský vek (v0.5)
- ✅ **A – hospodárstvo** (v0.5a, 11. 12. 2026): zber ako v AoE3 bez nosenia (drevo 0,5/s, bobule 0,67, farma 0,67, zlato 0,6, kameň 0,6), „+5“ nad hlavou, limity (strom 3, kríky 3, farma 5, baňa a lom 10 – celá skupina 3 políčok), farma 3×3 za 150 dreva, osadník 100 jedla / 25 s, 5 osadníkov na štarte, zhromaždisko centra mesta (⚑).
- ✅ **B – zvieratá** (v0.5b, 11. 12. 2026): stáda jeleňov (2 pri každej základni + po mape), lov – osadník strieľa z 3 políčok (12 poškodenia / 1,5 s, jeleň 36 životov, 400 jedla), stádo pri zásahu uteká, spracovanie 0,84/s, 5 osadníkov na zviera. Ohrada 3×3 (200 dreva, 30 s): ovca 100 jedla → 300, krava 200 → 600, priberajú stále, pri ohrade 5× rýchlejšie (10 zvierat naraz); zabitie a spracovanie 2,0/s. Ďalšie zviera sa berie samo.
- ✅ **C – prieskumník, poklady a hmla vojny** (v0.5c, 11. 12. 2026): hmla vojny (čierne = neobjavené, stmavené = teraz nevidíš; dohľad osadník 6, prieskumník 10, centrum 10, budova 5), prieskumník (300 životov, útok 15 / 1,5 s, rýchly, nezaberá obyvateľa, keď padne, vráti sa do centra o 60 s, mimo boja sa lieči), poklady 1–4 (100–400 surovín) so strážcami ako v AoE3 – napadnú každého do 4,5 políčka od pokladu, prenasledujú do 8 (vlk 80 životov / 6 útok, medveď 220 / 14), osadník 150 životov a môže padnúť. Poklady nie sú pri baniach, lomoch ani kríkoch.
- ✅ **D – trh, vylepšenia, postup do veku** (v0.5d, 11. 12. 2026): trh 3×3 (350 dreva, 45 s) – kúpa/predaj 100 jedla, dreva, kameňa za zlato (začína 100, kúpa +5, predaj −5, predaj za 70 % ceny, ceny sa vracajú k 100). Vylepšenia na trhu (ako AoE3 vek 1): Lovecké psy (lov +10 %), Rámová píla (drevo +10 %), Ryžovanie zlata (+10 %), Kamenárske dláta (kameň +10 %), Zberačské koše (bobule +10 %). Postup do Koloniálneho veku v centre mesta: 800 jedla, 40 s.
- ✅ **Opravy + mlyn** (v0.5e1, 11. 12. 2026): trh už nie je v menu stavieb dvakrát, nepriateľský prieskumník sa ukazuje správne, texty verzií v menu podľa plánu. **Mlyn** 3×3 (200 dreva + 50 kameňa, 40 s): farma dáva **pšenicu** (nová surovina v lište, ikonka farmy), každý hotový mlyn ju melie na chlieb = jedlo 3/s. Bez mlyna sa pšenica hromadí (upozornenie). Bot si mlyn postaví sám.
- ✅ **E1 – kráľovstvá a obtiažnosti** (v0.5e1): 5 obtiažností v menu Dobyvateľ (pamätá si výber), bot dostane náhodné kráľovstvo z 22 civilizácií AoE3 (Britská ríša, Francúzske kráľovstvo, Španielska koruna, Portugalské kráľovstvo, Holandská republika, Nemecké kniežatstvá, Ruské cárstvo, Osmanská ríša, Švédske kráľovstvo, Talianske štáty, Maltézsky rád, Aztécka ríša, Inkská ríša, Irokézsky spolok, Lakotský národ, Čínska ríša, Japonský šógunát, Mughalská ríša, Etiópska ríša, Hauská ríša, Mexická republika, Spojené štáty). Tlačidlo 👑 v lište = tabuľka kráľovstiev (poradie, vek, skóre, obyvatelia). Skóre = zozbierané/10 + cena hotových budov/10 + obyvatelia×10 + vylepšenia×50 + (vek−1)×400. Obtiažnosť zatiaľ mení, ako často bot rozmýšľa a koľko má najviac osadníkov.
- ✅ **E2 – hospodárstvo bota** (v0.5e2, 11. 12. 2026): stály tréning (rad v centre 1–3 podľa obtiažnosti), domy včas (pri 0–5 voľných miestach), práca podľa fázy: bobule pri centre → lov jeleňov (nie pri strážcoch pokladov, max 4 lovci na jeleňa) → farmy + mlyny (~1 mlyn na farmu), drevo, zlato od 10 osadníkov, kameň len keď treba na mlyn. Stavajú drevorubači. Ohrada so 6 ovcami od Stredného. Prerozdelenie práce, keď niekde chýbajú ľudia. Nové parametre v DIFF: q, gap, par, bld, move. Test 15 min: Najľahší 15 osadníkov, Ľahký 25, Stredný–Najťažší ~40 (strop dáva rýchlosť centra 25 s).
- ✅ **E3 – prieskumník bota** (v0.5f, 11. 12. 2026): bot vidí len to, čo objavil (mapa objavenia po bunkách 4×4, ukladá sa). Prieskumník chodí v špirále od základne k najbližším neobjaveným miestam, berie poklady, ktorých strážcov podľa odhadu boja porazí (najvyšší stupeň podľa obtiažnosti: 1/2/3/4/4), bráni sa pri prieskume, z boja ustúpi domov pri 50–30 % životov a pokračuje pri 60 %. Lov a zber bota len na objavených miestach.
- ✅ **E4 – trh, vylepšenia, vek 2** (v0.5f): bot postaví trh (od Ľahkého, pri 12 osadníkoch), kupuje vylepšenia podľa toho, na čom robí najviac ľudí (Ľahký 2, ostatní všetky), necháva si jedlo na vek. Obchod od Ťažkého (predá prebytok dreva, dokúpi jedlo na vek, kameň). Postup do Koloniálneho veku podľa DIFF (ageVil, ageMin). Test 15 min na mape 96: Stredný vek 2 v 11,7. min, Ťažký 8,7., Najťažší 7–8. min; Najľahší a Ľahký po 15. min.
- ✅ **Kontrola a výkon** (v0.5f): plátno najviac 2× (na iPhone predtým 3×), hmla vojny jedným obrázkom – kreslenie 2,5× rýchlejšie, vzhľad rovnaký. Vyhladené cesty (osadníci chodia rovno, nie po schodíkoch). Nečinní osadníci sa rozostúpia, nestoja v sebe.
- ✅ **Objaviteľský vek je hotový.**

### 2. Koloniálny vek (v0.6)
Obrázky v assets/ (commit 80e02f9): stable, iron1–3, pike_/archer_/cav_ stand/walk/attack/dead, vil_dead, ic_iron, ic_pike, ic_archer, ic_cav, ic_bell (+ barracks, tower_wood). Obrázky jednotiek majú rôznu mierku podľa pózy – výška sa nastavuje v kóde pre každú pózu zvlášť.
- ✅ **A – železo** (v0.6a, 11. 12. 2026): nová surovina železo (ic_iron, v lište od Koloniálneho veku), železné bane iron1–3 (nekonečné, 10 osadníkov na baňu, 0,6/s ako zlato), pri každom hráčovi 1 baňa + pár po mape, trh kupuje/predáva železo. Kasárne, stajne a drevená veža sú zamknuté do Koloniálneho veku (v menu „Koloniálny vek“). Padlý osadník leží 30 s (vil_dead, tunika vo farbe hráča). Bot vo veku 2 ťaží železo (10–15 % ľudí, zásoba do 1000). Kronika: Železná ruka (500 železa). Staré uloženie dostane železné bane.
- ✅ **B – kasárne, stajne, jednotky** (v0.6b, 11. 12. 2026): kasárne 3×3 (200 dreva, 50 s) – pešiak (50 jedla, 30 dreva, 20 železa, 20 s, 130 životov), lukostrelec (50 jedla, 40 dreva, 10 železa, 20 s, 90 životov); stajne 3×3 (250 dreva, 50 s) – jazdec (100 jedla, 50 zlata, 40 železa, 30 s, 280 životov, 2 obyvatelia, rýchly). Rad 5, zhromaždisko ⚑ (len miesto na zemi), biele oblečenie v farbe hráča (oceľ a kôň ostanú), výška podľa pózy (UNIT.pose v data.js). Tlačidlo „Vojsko“ (vyberie všetko vojsko), dvojité ťuknutie na vojaka = vojsko na obrazovke, pochod v útvare (jazda vpredu, lukostrelci vzadu). Padlý vojak leží 30 s. Menšia horná lišta, keď je v nej veľa surovín.
- ✅ **C – boj** (v0.6c, 12. 12. 2026): nový súbor `js/combat.js`. Životy budov (centrum 3000, dom 800, farma/ohrada 1000, mlyn/trh 1500, kasárne/stajne 2000; rozostavaná budova má 10 % + podľa postupu), pásik životov pri poškodení. Vojak v pokoji sám napadne nepriateľa v dohľade (vojakov uprednostní pred osadníkmi), prenasleduje najviac dohľad + 4 políčka a vráti sa; zasiahnutý sa bráni. Ťuknutie na nepriateľa (jednotku alebo budovu) = útok bez obmedzenia vzdialenosti; prieskumník útočí len na jednotky; osadníci neútočia. Lukostrelec z 6 políčok. Bonusy: pešiak ×3 jazda, ×2 budovy; jazdec ×2 lukostrelci a osadníci; lukostrelec ×2 pešiaci, ×0,5 budovy. Pózy attack (lukostrelec mieri, pešiak a jazdec sa rozmachujú pri údere) a dead. Zničená budova zmizne. Osadník ťuknutím na poškodenú vlastnú budovu opravuje (zadarmo, 2× dlhšie ako stavba), potom sa vráti k práci. Vojaci zoberú poklad a bojujú so strážcami. Poplach „⚔ Útok!“ najviac raz za 20 s, štatistiky zabitých/stratených/zničených, XP za zabitie (2) a zničenie budovy (10). Šípy sa nekreslia (nie je obrázok).
- ✅ **D – obrana** (v0.6d, 12. 12. 2026): centrum mesta strieľa 3 šípy (8 poškodenia, raz za 2 s, dostrel 7) na nepriateľské jednotky, vojakov uprednostní. Zvon (tlačidlo v centre aj v paneli bez výberu): osadníci do 40 políčok bežia do najbližšieho centra, v každom najviac 10, každý +1 šíp; ostatní pracujú ďalej. „Do práce“ = koniec poplachu, každý sa vráti k práci, ktorú robil (zber, stavba, oprava). Keď centrum padne, osadníci vybehnú. Drevená veža 1×1 (100 dreva, 30 s, 1000 životov, 2 šípy, dostrel 7, dohľad 9, vlajka hráča) od Koloniálneho veku. Bot zvon a veže zatiaľ nepoužíva (časť F).
- ✅ **E – vylepšenia veku 2** (v0.6e, 12. 12. 2026): trh od Koloniálneho veku – Gátrová píla (drevo +20 %), Hlbinné šachty (zlato +20 %), Banské vozíky (železo +20 %) po 250 jedla + 250 dreva, 40 s; Sejačka (farmy +20 %, 300 dreva + 150 zlata). Kasárne: Veteránski pešiaci, Veteránski lukostrelci (200 jedla + 100 zlata, 40 s), stajne: Veteránska jazda (250 jedla + 150 zlata, 45 s) – +20 % životy aj útok, platí aj pre už vycvičené jednotky (ranení si držia pomer životov). Budova môže skúmať a zároveň cvičiť. Bot: na trhu Najľahší 0, Ľahký 2, Stredný 6, Ťažký a Najťažší všetkých 9 (podľa toho, kde robí najviac ľudí); vo vojsku Ľahký 1, Stredný 2, Ťažký/Najťažší 3 (najprv pre jednotky, ktorých má najviac) – prejaví sa, keď bot postaví kasárne (časť F). Test 22 min: Stredný 6 + 2, Najťažší 7 + 2 (bez stajní).
- ✅ **F – vojsko bota** (v0.6f, 12. 12. 2026): nový súbor `js/army.js`. Bot vo Koloniálnom veku stavia kasárne (Ťažký/Najťažší neskôr druhé), stajne (od Stredného) a drevené veže (Stredný 1, Ťažký 2, Najťažší 3). Stále trénuje vojsko do stropu (Najľahší 6, Ľahký 12, Stredný 20, Ťažký 30, Najťažší 40 obyvateľov), osadníkov najviac 100 − vojsko. Mix pešiak/lukostrelec/jazdec, od Stredného podľa toho, čo u teba videl (proti jazde pešiakov, proti pešiakom lukostrelcov, proti lukostrelcom jazdu). Obrana: nepriatelia do 18 políčok od centra alebo 8 od budovy → celé domáce vojsko útočí, pri veľkej hrozbe sa vlna vráti; zvon (od Ľahkého), keď vojsko nestačí, koniec poplachu 8 s po odchode nepriateľa. Útoky vo vlnách: najskôr v minúte 24/18/14/12/10, prvá vlna 4/6/10/14/18 obyvateľov, každá ďalšia +2; pochod na zhromaždisko 9 políčok pred cieľom, potom boj (jednotky skôr než budovy, centrum a veže až nakoniec). Ústup celej vlny pod tretinu sily, ranení (od Stredného, pod 30–40 % životov) idú domov. **Liečenie**: vojak v pokoji do 10 políčok od vlastného centra mesta sa lieči 1,5 života/s (platí aj pre hráča). Vo veku 2 bot menej hromadí jedlo, viac dreva, Ťažký/Najťažší dokupujú drevo na trhu. Test: Stredný útočí ~14.–16. min, Najťažší ~15. min (zničil nebránené centrum v 16. min), bot proti botovi – obrana, zvon a ústupy fungujú.
- **G – výhra a prehra**: prehra = žiadne centrum ani osadníci, výhra = to isté u všetkých botov. Obrazovka výsledku, štatistiky, XP za výhru, nové činy v Kronike.

### 3. Pevnostný vek (v0.7)
Pevnosť, delostrelectvo a obliehanie, kamenná veža, hradby a brána, kováč (vylepšenia útoku a obrany), silnejšie jednotky, vylepšenia veku 3, bot v pevnostnom veku.

### 4. Priemyselný vek (v0.8)
Továreň / manufaktúra (automatická produkcia surovín), banka, ťažké delá, hospodárske vylepšenia, bot v priemyselnom veku.

### 5. Imperiálny vek (v0.9)
Imperiálne vylepšenia jednotiek a budov, najsilnejšie jednotky, prípadne víťazný monument, bot v imperiálnom veku.

### 6. Dobyvateľ naplno (v1.0)
1–7 botov, obtiažnosť, hmla vojny, tímy, štatistiky po hre. Otvorené: domovské mesto a zásielky áno/nie.

### 7. Vek bez konca (v1.1+)
Veľký svet, boti sa samé rozvíjajú cez veky, obchodujú, uzatvárajú spojenectvá, vedú vojny, vznikajú nové civilizácie.

### Priebežne
Ladenie – vyváženie, výkon, opravy podľa testov.

## Štruktúra kódu (od v0.2)
- `index.html` – len kostra stránky, `css/style.css` – vzhľad
- `js/data.js` – ceny, budovy, zdroje, tituly, XP · `js/assets.js` – načítanie a prefarbenie spritov
- `js/map.js` – mapa, izometria, generovanie, hľadanie cesty (A*) · `js/units.js` – osadníci, budovy, príkazy
- `js/tech.js` – vylepšenia, trh, veky · `js/animals.js` – zvieratá, lov, ohrada · `js/explore.js` – hmla vojny, prieskumník, poklady, strážcovia · `js/bot.js` – súper · `js/combat.js` – boj a obrana · `js/army.js` – vojsko bota · `js/kingdoms.js` – skóre a tabuľka kráľovstiev · `js/render.js` – kreslenie · `js/input.js` – dotyk/myš · `js/ui.js` – horná lišta a panel výberu
- `js/profile.js` – Panovník, XP, Kronika činov · `js/menu.js` – menu a nastavenia · `js/minimap.js` – minimapa · `js/main.js` – slučka a ukladanie
- Uloženie: `imperium2` (hra), `imperium_profil` (profil, nastavenia)
