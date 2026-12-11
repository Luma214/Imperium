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

## Postup (každý krok zvlášť)
1. **v0.2** – izometrická mapa so spritmi, hlavné menu + profil Panovník (meno, titul, XP), Kronika činov (základné achievementy), panel výberu ako v AoE (ťuk na osadníka → ikonky stavieb s názvom a cenou; ťuk na centrum → tréning s lištou), info o vybranom objekte (napr. „Dub – drevo 87/100“ s lištou), lišta postupu zbierania/stavby
2. Kasárne, vojaci, boj, výhra (Dobyvateľ)
3. Éry
4. Veže, trh, hradby
5. Nastavenie Dobyvateľa (mapa, počet botov, obtiažnosť)
6. Vek bez konca
