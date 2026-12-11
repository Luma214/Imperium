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
oak1-3, pine1-3, stone1-3, gold1-3, berry1-3, grass1-4 (izometrické dlaždice), towncenter, house1-2, farm, barracks, market, tower_wood, tower_stone, vil_*, ic_food/wood/stone/gold/house/farm/tc/vil (ikonky)

## Pravidlá práce
- Každý krok = nová konverzácia, s plným limitom. Kód rozdelený na menšie súbory (js/map.js, js/units.js, js/ui.js, js/bot.js, js/menu.js…), opravy len v dotknutom súbore.
- Po každej hotovej časti commit + push na main. Michal testuje na luma214.github.io/imperium a posiela spätnú väzbu naraz v jednom zozname.
- Pred krokom, ktorý potrebuje novú grafiku, dať Michalovi texty pre Gemini (rovnaký štýl: Stronghold 2001, izometria 2:1, magenta #FF00FF pozadie).

## Postup
1. ✅ **v0.2 Nový základ** (hotové 11. 12. 2026) – izometrická mapa so spritmi z assets (tráva, stromy, kamene, zlato, kríky, budovy, osadník prefarbený na farbu hráča, animácia kódom), hlavné menu (Pokračovať, Dobyvateľ, Vek bez konca, Panovník, Kronika činov, Nastavenia), profil Panovník (meno, titul, XP lišta), Kronika činov (achievementy z toho, čo hra vie), panel výberu ako v AoE (osadník → ikonky stavieb s názvom a cenou; centrum → tréning s lištou), info o vybranom objekte (napr. „Dub – drevo 87/100“), lišta postupu zbierania a stavby, osadníci obchádzajú prekážky.
1b. ✅ **v0.2.1 Vylepšenie základu** (hotové 11. 12. 2026) – tlačidlá +, − a ⌂ (návrat k centru) vpravo s plynulou animáciou, oddialenie až 0,35×, plynulá chôdza osadníkov kódom (krok nôh podľa prejdenej dráhy, dvíhanie a náklon tela, ukotvenie na chodidlá), dojazd mapy po pustení prsta, panel siaha pod okraj (žiadny zelený pás v Safari), mapa Obrovská 96×96 (výkon overený – rovnaký ako 48×48). XP a tituly sa doladia neskôr.
2. **v0.3 Vojna** – kasárne, pešiak, lukostrelec, jazdec, boj, HP jednotiek a budov, bot útočí, výhra/prehra, XP za výhru. (Gemini: vojaci)
3. **v0.4 Éry** – doba kamenná → bronzová → stredovek → renesancia, postup cez centrum, vylepšenia a nové jednotky, budovy menia vzhľad. (Gemini: budovy pre éry)
4. **v0.5 Obrana a obchod** – veže (drevená, kamenná), hradby a brána, trh (výmena surovín), kováč (vylepšenia). (Gemini: hradby, kováč)
5. **v0.6 Dobyvateľ naplno** – nastavenie veľkosti mapy, počtu botov (1–5) a obtiažnosti, hmla vojny, minimapa, obliehacie stroje. (Gemini: katapult, baranidlo)
6. **v0.7 Vek bez konca** – veľký svet, boti sa rozvíjajú, obchodujú, uzatvárajú spojenectvá a vojny, vznik nových civilizácií, diplomacia.
7. **Ladenie** – vyváženie, výkon, opravy podľa testov.

## Štruktúra kódu (od v0.2)
- `index.html` – len kostra stránky, `css/style.css` – vzhľad
- `js/data.js` – ceny, budovy, zdroje, tituly, XP · `js/assets.js` – načítanie a prefarbenie spritov
- `js/map.js` – mapa, izometria, generovanie, hľadanie cesty (A*) · `js/units.js` – osadníci, budovy, príkazy
- `js/bot.js` – súper · `js/render.js` – kreslenie · `js/input.js` – dotyk/myš · `js/ui.js` – horná lišta a panel výberu
- `js/profile.js` – Panovník, XP, Kronika činov · `js/menu.js` – menu a nastavenia · `js/main.js` – slučka a ukladanie
- Uloženie: `imperium2` (hra), `imperium_profil` (profil, nastavenia)
