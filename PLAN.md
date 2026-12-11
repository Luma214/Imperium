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
oak1-3, pine1-3, stone1-3, gold1-3, berry1-3, grass1-4 (izometrické dlaždice), towncenter, house1-2, farm, barracks, market, tower_wood, tower_stone, vil_*, ic_food/wood/stone/gold/house/farm/tc/vil (ikonky). Nepoužité zatiaľ: barracks, market, tower_wood, tower_stone (zamknuté v menu stavieb).

## Cieľ
Všetky funkcie Age of Empires 3 DE na mobile (nie grafika ani animácie, ale funkcie), so súčasnou grafikou. Pomaly, ale isto a poriadne.

## Pravidlá práce
- Kód rozdelený na menšie súbory, opravy len v dotknutom súbore. Pred každým krokom najprv presný plán, potom kód.
- Po každej hotovej časti test v prehliadači, commit + push na main. Michal testuje na luma214.github.io/imperium a posiela spätnú väzbu naraz v jednom zozname.
- **Nič sa nekreslí kódom namiesto obrázkov.** Pred krokom, ktorý potrebuje novú grafiku, dať Michalovi presné názvy súborov a prompty pre Gemini (štýl Stronghold 2001 / AoE2, izometria 2:1, magenta #FF00FF pozadie, postavy otočené doprava, biela tunika na prefarbenie). Kód až keď sú obrázky v assets/.

## Postup
1. ✅ **v0.2 Nový základ** (11. 12. 2026) – izometrická mapa so spritmi, menu, profil Panovník, Kronika činov, panel výberu ako v AoE, zber a stavba, hľadanie cesty.
1b. ✅ **v0.2.1 Vylepšenie základu** (11. 12. 2026) – tlačidlá +, −, ⌂, plynulá chôdza, dojazd mapy.
2. ✅ **v0.4 Oprava základu + nová mapa** (11. 12. 2026, spojené pôvodné v0.3 a v0.4)
   - ťuknutie na vlastnú budovu s vybraným osadníkom ju vyberie (osadníka tam pošle len pri stavbe, farme alebo odnose surovín)
   - stavajú len vybraní osadníci (bez výberu len nečinný), po dostavaní sa vrátia k predošlej práci
   - mapy Malá 64, Stredná 96, Veľká 144, Obrovská 216 (5× plocha oproti 96×96)
   - menej stromov, strom = 400 dreva, po vyťažení zmizne; kríky 200 jedla
   - lomy a zlaté bane sa nikdy neminú: pri každom hráčovi 1 lom + 2 zlaté bane, pár ďalších na mape
   - minimapa vpravo hore, rýchlejšie hľadanie cesty
3. **v0.5 Zvieratá a poklady** – divá zver (jeleň) na mäso, domáce zvieratá (krava, ovca) a ohrada, prieskumník, poklady strážené vlkmi a medveďmi. Obrázky: deer_*, cow_*, sheep_*, wolf_*, bear_*, exp_*, ic_exp, pen, ic_pen, treasure1–4, ic_meat (prompty dané 11. 12.). Otvorené: či strážcovia napadnú každého pri poklade, alebo sa len bránia.
4. **v0.6 Vojna** – kasárne, stajne, strelnica, pešiak, lukostrelec, jazdec, životy jednotiek a budov, boj (kameň–papier–nožnice), centrum strieľa, zvon (osadníci do centra), bot útočí, výhra/prehra. (Gemini: vojaci v 3 pózach + ikonky)
5. **v0.7 Veky a vylepšenia** – postup do vekov cez centrum mesta (odomyká budovy a jednotky), vylepšenia osadníkov v centre, trh, kováč. Otvorené: 5 vekov ako AoE3, alebo kamenná → bronzová → stredovek → renesancia; domovské mesto a zásielky áno/nie.
6. **v0.8 Obrana** – veže (drevená, kamenná), hradby, brána.
7. **v0.9 Dobyvateľ naplno** – 1–7 botov, obtiažnosť, hmla vojny, obliehacie stroje.
8. **v1.0 Vek bez konca** – veľký svet, boti sa rozvíjajú, obchodujú, spojenectvá, vojny, nové civilizácie.
9. **Ladenie** – vyváženie, výkon, opravy podľa testov.

## Štruktúra kódu (od v0.2)
- `index.html` – len kostra stránky, `css/style.css` – vzhľad
- `js/data.js` – ceny, budovy, zdroje, tituly, XP · `js/assets.js` – načítanie a prefarbenie spritov
- `js/map.js` – mapa, izometria, generovanie, hľadanie cesty (A*) · `js/units.js` – osadníci, budovy, príkazy
- `js/bot.js` – súper · `js/render.js` – kreslenie · `js/input.js` – dotyk/myš · `js/ui.js` – horná lišta a panel výberu
- `js/profile.js` – Panovník, XP, Kronika činov · `js/menu.js` – menu a nastavenia · `js/minimap.js` – minimapa · `js/main.js` – slučka a ukladanie
- Uloženie: `imperium2` (hra), `imperium_profil` (profil, nastavenia)
