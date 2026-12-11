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
oak1-3, pine1-3, stone1-3, gold1-3, berry1-3, grass1-4 (izometrické dlaždice), towncenter, house1-2, farm, barracks, market, tower_wood, tower_stone, vil_*, ic_food/wood/stone/gold/house/farm/tc/vil (ikonky). Nepoužité zatiaľ: barracks, market, tower_wood, tower_stone (zamknuté v menu stavieb). Použité od v0.5b/c: deer_*, cow_*, sheep_*, pen, ic_pen, ic_meat, wolf_*, bear_*, exp_*, ic_exp, treasure1–4.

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
- ⏳ **Mlyn** (pšenica z farmy → chlieb): čaká na obrázky mill.png a ic_mill.png z Gemini.
- **E – bot** (v0.5e): bot hrá celý vek 1 (hospodárstvo, lov, ohrada, poklady, vylepšenia, postup do veku 2), 5 obtiažností, tabuľka kráľovstiev.

### 2. Koloniálny vek (v0.6)
Železo (ruda z baní), kasárne, stajne, prvé vojenské jednotky (pešiak, lukostrelec, jazdec), životy jednotiek a budov, boj (kameň–papier–nožnice), centrum mesta strieľa, zvon (osadníci do centra), drevená veža, bot útočí, výhra/prehra. Vylepšenia veku 2. Pred začatím: zoznam obrázkov + prompty pre Gemini.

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
- `js/tech.js` – vylepšenia, trh, veky · `js/animals.js` – zvieratá, lov, ohrada · `js/explore.js` – hmla vojny, prieskumník, poklady, strážcovia · `js/bot.js` – súper · `js/render.js` – kreslenie · `js/input.js` – dotyk/myš · `js/ui.js` – horná lišta a panel výberu
- `js/profile.js` – Panovník, XP, Kronika činov · `js/menu.js` – menu a nastavenia · `js/minimap.js` – minimapa · `js/main.js` – slučka a ukladanie
- Uloženie: `imperium2` (hra), `imperium_profil` (profil, nastavenia)
