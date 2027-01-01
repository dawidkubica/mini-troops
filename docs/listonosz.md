# Listonosz: zasady, liczby i dane map

Tryb jest wdrożony: zasady są w `js/listonosz.js`, miejsca na mapach w `js/listonosz-mapy.js`. Wszystkie liczby siedzą w stałej `LISTONOSZ` na górze pierwszego pliku. Liczby oznaczone **(zmierzone)** pochodzą z meczów bot kontra bot.

## 1. Zasady

| Temat | Decyzja |
|---|---|
| Nazwa | „Listonosz” w menu, na ekranie meczu i na ekranie końcowym |
| Miejsce w menu | Pozycja w „Zasadach gry”, osobno w Laserach i w Sieciach |
| Mapy | Wszystkie 12 |
| Format | 5 na 5, 3:00 albo 15 punktów, co nastąpi wcześniej |
| Punkty | Zwykła paczka 1, priorytetowa 2. Trafienia nie dają ani nie zabierają punktów |
| Wynik | Ostatnia dostawa może przebić 15, np. 16:12. Równo po 3:00 to remis |
| Długość meczu **(zmierzone)** | Zwykle od 1:00 do 2:30, rzadko pełne 3:00 |

## 2. Paczki

- Na mapie są naraz **trzy paczki**: jedna priorytetowa w połowie drogi między bazami i po jednej zwykłej bliżej każdej z drużyn.
- Po dostawie następna zwykła pojawia się po 5 s, priorytetowa po 16 s. Miejsce widać 3 s wcześniej.
- Priorytet jest zapowiadany z nazwą miejsca, np. „Priorytet na moście!”.
- Upuszczona paczka czeka 20 s, a potem wraca na pocztę. Nietknięta po 40 s przenosi się gdzie indziej.
- **Podnoszenie tylko klawiszem** `E` (pad: przycisk uwalniania, telefon: „Podnieś”), z odległości do 2 m.
- Nieść można do trzech. Każda zwykła zwalnia o 6%, priorytetowa o 12%, razem najwyżej o 24%.
- Lądowanie szybsze niż 17,5 m/s (spadek z około 5,5 m bez spadochronu) gubi wszystkie paczki.

### Podanie

- `F` (pad: przycisk drona, telefon: „Podaj”) rzuca paczkę koledze najbliżej celownika, do 22 m, także na wyższy poziom. Nic nie może zasłaniać drogi.
- Gdy nikogo nie ma na linii, paczka leci zwykłym rzutem przed siebie.
- **Sztafeta:** po udanym podaniu obaj biegną przez 4 s o 20% szybciej. Ta sama paczka daje to najwyżej co 6 s. Bonus jest czasowy, nie punktowy, żeby nie opłacało się podawać w kółko.

### Trafienia

| Zdarzenie | Skutek |
|---|---|
| Kurier stracił 45 punktów baterii | Gubi jedną paczkę i lekko go odrzuca |
| Bateria spadła do zera | Gubi wszystkie, odrzuca go i zostaje oszołomiony (w Sieciach: owinięty) |
| Wstawanie | `Q` po 2,5 s albo kolega klawiszem `E` po 0,6 s. Dron nie przylatuje |
| Po wstaniu | 2,5 s ochrony |

Dym działa jak w innych trybach. Boty puszczają go przy priorytecie i przy punkcie odbioru.

## 3. Punkty odbioru

- **Skrzynka drużyny** przy bazie działa zawsze i tylko dla swoich. Chorągiewka podnosi się, gdy ktoś z drużyny niesie paczkę.
- **Okienko pocztowe** przyjmuje paczki obu drużyn. Otwiera się po 30 s, działa 30 s, potem 25 s przerwy i nowe miejsce.
- Wystarczy wejść w strefę: paczki wpadają same, jedna co 0,35 s.

## 4. Widoczność i ekran

- Słupy światła używają zwykłego mieszania, a nie dodawania, więc nie prześwietlają obrazu z ACES ani bez niego. W nocy są o połowę słabsze.
- Gra nie używa `ACESFilmicToneMapping` z Three.js. ACES jest osobnym krokiem w `js/grafika.js`.
- Paczka w wodzie unosi się na powierzchni i powoli dryfuje do brzegu. W kałuży leży na tafli. Z lawy, trampolin i przepaści trafia na najbliższą ścieżkę.
- Na ekranie: liczba niesionych paczek, strzałka i odległość do najbliższego punktu odbioru, znaczniki paczek, kuriera z priorytetem i okienka z czasem.
- Wynik u góry to punkty drużyn. Liczbę doręczonych paczek każdego gracza pokazuje tabela (`Tab` i koniec meczu), razem z podaniami i zatrzymanymi kurierami.

## 5. Losowe akcje

Częstość wybiera się w menu jak w innych trybach: wyłączone, rzadkie, częste. Tryb ma własny zestaw:

| Akcja | Waga | Czas | Wpływ |
|---|---|---|---|
| Przeciąg | 3 | 25 s | Znosi spadochron i rzuty, zasięg podania spada do 60% |
| Gorący cukier | 3 | 35 s | Priorytet liczy się podwójnie (4 punkty) i od razu pojawia się na mapie |
| Deszcz dymu | 2 | 25 s | Chmury zasłaniają drogę |
| Ulewa | 2 | 35 s | Kałuże wydłużają ślizg `C`, paczki pływają |
| Wielka ewakuacja | 2 | 25 s | `Q` działa po 0,6 s, `E` po 0,15 s |
| Awaria zasilania | 1 | 25 s | Ciemno, paczki świecą |
| Niska grawitacja (we wnętrzach: Wentylator) | 1 | 25 s | Wyższe skoki i łagodniejsze lądowania |

## 6. Dane map

`LISTONOSZ_MAPY[id]` opisuje to, co trzeba wskazać ręcznie. Resztę `Listonosz.opis()` bierze z samej mapy.

| Pole | Skąd |
|---|---|
| `footprintScale` | plik map, zależy od niego zasięg podania |
| `parcelSpawns[]` | plik map: `{ x, z, y?, typ, strona, nazwa }` |
| `dropOffZones.neutral[]` | plik map: `{ x, z, y?, nazwa }` |
| `dropOffZones.green`, `.orange` | bazy drużyn |
| `waterZone(x, z)`, `puddleZones(x, z)` | funkcje: wysokość wody lub kałuży albo `null`. Woda w grze się podnosi, więc stała lista stref byłaby nieprawdziwa |
| `catapults[]` | wszystkie odbijające przedmioty mapy |

Współrzędne są już w jednostkach świata, więc nie mnoży się ich przez `footprintScale`.

Nowa mapa działa bez wpisu: `Listonosz.wyznacz()` sam znajduje miejsca, licząc drogę od obu baz. Wpis dodaje nazwy i lepiej dobrane punkty.

## 7. Boty

1. Kto niesie, idzie do najbliższego otwartego punktu. Po drodze bierze paczkę, jeśli leży blisko.
2. Kto nie niesie, wybiera najlepszą paczkę, do której nie ma bliżej nikt z drużyny.
3. Bez paczki dla siebie goni kuriera rywali albo osłania swojego, a gdy nie ma kogo, patroluje miejsca paczek.
4. Podaje koledze, który jest co najmniej 7 m bliżej celu, także graczowi.
5. Podnosi po 0,9 s (łatwi), 0,45 s (normalni) albo 0,2 s (trudni). Koledzy gracza zawsze po 0,45 s.
