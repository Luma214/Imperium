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
oak1-3, pine1-3, stone1-3, gold1-3, berry1-3, grass1-4 (izometrické dlaždice), towncenter, house1-2, farm, barracks, market, tower_wood, tower_stone, vil_*, ic_food/wood/stone/gold/house/farm/tc/vil (ikonky). Nepoužité zatiaľ: barracks, market, tower_wood, tower_stone (zamknuté v menu stavieb). Pre vek 1 pripravené (zatiaľ nepoužité): deer_*, cow_*, sheep_*, wolf_*, bear_* (stand/walk/attack/dead), exp_stand/walk/attack, ic_exp, pen, ic_pen, treasure1–4, ic_meat.

## Cieľ
Všetky funkcie Age of Empires 3 DE na mobile (nie grafika ani animácie, ale funkcie), so súčasnou grafikou. Pomaly, ale isto a poriadne.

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
- **A – hospodárstvo** (v0.5a): spôsob zberu (AoE3 bez nosenia / AoE2 s nosením a skladmi – rozhodne Michal), „+N“ nad hlavou osadníka, limity osadníkov na surovine (farma 5, baňa 10, strom 3), zhromaždisko centra mesta.
- **B – zvieratá** (v0.5b): lov jeleňov (mäso), ohrada s kravami a ovcami (vykrmovanie). Obrázky: deer_*, cow_*, sheep_*, pen, ic_pen, ic_meat.
- **C – prieskumník a poklady** (v0.5c): prieskumník, poklady 1–4 so strážcami (vlky, medvede), jednoduchý boj, ktorý na to treba. Rozhodnúť: strážcovia napadnú každého pri poklade, alebo sa len bránia. Obrázky: exp_*, ic_exp, wolf_*, bear_*, treasure1–4.
- **D – vylepšenia a trh** (v0.5d): vylepšenia v centre mesta, trh (výmena surovín), postup do Koloniálneho veku.
- **E – bot** (v0.5e): bot hrá celý vek 1 (hospodárstvo, lov, ohrada, poklady, vylepšenia, postup do veku 2).

### 2. Koloniálny vek (v0.6)
Kasárne, stajne, prvé vojenské jednotky (pešiak, lukostrelec, jazdec), životy jednotiek a budov, boj (kameň–papier–nožnice), centrum mesta strieľa, zvon (osadníci do centra), drevená veža, bot útočí, výhra/prehra. Vylepšenia veku 2. Pred začatím: zoznam obrázkov + prompty pre Gemini.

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
- `js/bot.js` – súper · `js/render.js` – kreslenie · `js/input.js` – dotyk/myš · `js/ui.js` – horná lišta a panel výberu
- `js/profile.js` – Panovník, XP, Kronika činov · `js/menu.js` – menu a nastavenia · `js/minimap.js` – minimapa · `js/main.js` – slučka a ukladanie
- Uloženie: `imperium2` (hra), `imperium_profil` (profil, nastavenia)
