# Bieg z kolorową farbką: specyfikacja do wdrożenia

Stan kodu: wersja 2.34 oraz menu z osobnymi trybami. Liczby oznaczone **(zmierzone)** pochodzą z uruchomionej gry, **(z kodu)** z plików, a **(start)** to wartości początkowe do dostrojenia w meczach botów.

## 0. Najważniejsze decyzje

| Temat | Decyzja |
|---|---|
| Miejsce w menu | Czwarta karta na ekranie startowym, obok Laserów, Sieci i Łapania motyli. Własne podmenu. |
| Cel | Największy ważony procent powierzchni po 3:00. |
| Podłoga | Maluje się tylko ruchem. Narzędzie skierowane w podłogę nic nie zmienia. |
| Ściany | Malują się tylko pędzlem albo sprayem. Ruch nic na nich nie zmienia. |
| Wagi | Podłoga 1, ściana do 2,4 m nad oparciem 1,5, ściana 2,4–4 m 2. |
| Kontakt z rywalem | Krótkie „chlapnięcie”: 0,6 s wolniejszego biegu. Bez eliminacji. |
| Remis | Porównanie dokładnych liczb całkowitych. Równo znaczy remis, bez dogrywki. |
| Mapy na start | 11 z 12. Małpi gaj dochodzi później (punkt 8.4). |

### Różnice między założeniami a obecnym kodem

Tych rzeczy z opisu trybu w grze nie ma albo nazywają się inaczej:

| Założenie | Stan faktyczny | Co robimy |
|---|---|---|
| Powierzchnie `Box3` | Kolizje mają własne kształty: `box` (obrót wokół Y), `cyl`, `sph`, `ramp` w `js/fizyka.js` | Flagi trafiają na te kształty |
| `ACESFilmicToneMapping` | Three.js nie mapuje tonów. ACES to osobny krok w `js/grafika.js`, a na jakości „niska” jest wyłączony | Kolory sprawdzamy z ACES i bez niego |
| `footprintScale` | Nie istnieje | Nowe pole mapy, wartości w punkcie 8.2 |
| `floorPaintable`, `wallPaintable`, `washZones` | Nie istnieją | Nowe pola, domyślnie wyliczane automatycznie |
| Skok napięcia | Akcja `awaria` („Awaria zasilania”) | Używamy jej pod obecną nazwą |
| Przeciąg | Nie istnieje. Najbliższa jest `ksiezyc`, która we wnętrzach nazywa się „Wentylator”, ale zmienia grawitację | Nowa akcja `przeciag`, tylko w tym trybie |
| Ciągłe respawny | Bez eliminacji nie ma po czym wracać | Powrót następuje tylko po wypadnięciu z mapy |

## 1. Tryb i jego odrębność

**Nazwa** wszędzie jednakowa: „Bieg z kolorową farbką”. Identyfikator w kodzie: `farbka`.

**Podmenu** (układ jak w innych trybach): mapa, narzędzie (Pędzel albo Spray), przeciwnicy, losowe akcje, „Graj”. Nie ma w nim broni ani wyboru zasad. Wybór narzędzia i mapy zapisuje się jak w pozostałych trybach.

**Wyłączone:** lasery, sieci, celownik trafień, bateria życia, nokauty, drony, tarcze, ładowarki, zrzuty broni, lista złapanych.

**Zostają:** bieg, wślizg, wspinanie, spadochron, lina z hakiem, dym, gwiazdki, pad i dotyk.

### Przebieg meczu
1. Start w bazach. Przez 3 s widać napis „Malujcie!”, zegar już idzie.
2. Gra trwa 180 s.
3. Od 20 s do końca trwa **Finałowy chlust**: zbiornik napełnia się dwa razy szybciej, a ślad na podłodze jest szerszy o 25%. Dotyczy obu drużyn.
4. O 0:00 malowanie się zatrzymuje. Lecące krople już się nie liczą.
5. Przez 4 s kamera pokazuje mapę z góry, a paski rosną do wyniku. Potem tabela.

### Bazy i powroty
- Baza to koło o promieniu 6 m wokół `Tryb.spots().base` **(zmierzone: 200–245 m² na mapę dla obu baz razem)**.
- Pole bazy nie liczy się do wyniku i nie przyjmuje żadnej farby.
- Rywal nie może wejść do cudzej bazy: miękka bariera wypycha go z prędkością 6 m/s. Strumień farby zatrzymuje się na granicy.
- Wyjścia z bazy: w pasie 3 m za granicą nie działa chlapnięcie, więc nie da się pilnować wyjścia.
- Powrót następuje tylko po wypadnięciu poza mapę (`wypadl`) albo utknięciu. Od razu, z pełnym zbiornikiem i 4 s ochrony (`MECZ.ochrona`, z kodu).
- Lawa odrzuca jak dotąd i nie powoduje powrotu.

## 2. Malowanie

### 2.1 Podłoga: ruch

Prędkości **(z kodu)**: bieg 8,2 m/s, sprint 11,9 m/s, wślizg 16 m/s przez 0,72 s.

| Czynność | Szerokość śladu × `footprintScale` (start) | Uwagi |
|---|---|---|
| Chód w kucki | 0,8 m | |
| Bieg i sprint | 1,2 m | Sprint maluje więcej, bo jest szybszy |
| Wślizg | 2,0 m | Najwyżej około 11 m długości |
| Lądowanie po skoku | koło o promieniu 0,9 + 0,18 × wysokość spadku, najwyżej 2,6 m | Od 1,2 m spadku, najczęściej co 1,5 s |
| Lądowanie na spadochronie | koło o promieniu 2,4 m | Stała wielkość, bo opadanie jest wolne |

- Ślad to odcinek z zaokrąglonymi końcami między poprzednią i obecną pozycją, więc nie ma dziur przy niskim FPS.
- Ślad się przerywa w powietrzu, na linie, w wodzie i gdy pozycja skoczy o więcej niż 3 m.
- Malują się tylko pola na wysokości stóp ±0,35 m. Kładka nie maluje podłogi pod sobą.
- Ruch nie zużywa zbiornika i działa zawsze.
- Podłoga to: teren, górne ściany `box` i `cyl` oraz `ramp` o nachyleniu do 45°.

### 2.2 Ściany: narzędzie

| | Pędzel | Spray |
|---|---|---|
| Zasięg | 2,6 m | 2–9 m |
| Kształt | pas 1,4 m | koło o średnicy 1,0 m z bliska, 2,2 m na 6 m, 2,8 m na 9 m |
| Siła | od razu 2 warstwy | 1 warstwa co 0,15 s |
| Ciągłe malowanie z pełnego zbiornika | 10 s | 5 s |
| Pełne napełnienie | 2,5 s | 3 s |
| Mocna strona | odbija ściany rywala, precyzyjny | szybko pokrywa puste ściany z dystansu |

Reguły wspólne:
- Trafienie wyznacza promień z kamery, skrócony do zasięgu liczonego od postaci. Między postacią a ścianą nie może być przeszkody.
- Pole ściany maluje się, gdy leży w kształcie narzędzia, jest zwrócone do postaci i kąt patrzenia nie przekracza 80° od prostopadłej.
- Przy ostrym kącie ślad się wydłuża, ale jedno użycie obejmuje najwyżej 60 pól.
- Podczas wspinania działa tylko pędzel, z zasięgiem 1,8 m. Dzięki temu Spacja otwiera pola warte 2.
- Celowanie zwęża kształt o 40% i nie zmienia zużycia.
- W tym silniku trzymanie strzału wyłącza sprint **(z kodu)**. Tak zostaje: gracz wybiera między szybkim bieganiem a malowaniem ścian.

### 2.3 Zamalowywanie

| Sytuacja | Skutek |
|---|---|
| Podłoga rywala | Zmienia kolor od razu |
| Pusta ściana | Pierwsza warstwa już daje punkty, druga ją wzmacnia |
| Ściana rywala, pędzel | Zmienia kolor od razu, ma 1 warstwę |
| Ściana rywala, spray | Zdejmuje po jednej warstwie, następna warstwa jest już własna |
| Pole zmieniło właściciela | Przez 0,3 s nie zmieni się ponownie, żeby nie migotało |

Chodzenie po farbie rywala niczego nie spowalnia.

### 2.4 Chlapnięcie rywala
- Wywołuje je strumień albo pociągnięcie pędzla, które dotknie rywala.
- Skutek: przez 0,6 s bieg ma 75% prędkości, a na postaci widać plamy przez 3 s.
- Potem rywal jest odporny przez 4 s. Chlapnięcie nie przerywa malowania i nie zabiera farby.
- Nie działa na graczy z ochroną, w bazie i w pasie przy wyjściu.
- Nie daje punktów i nie ma go w tabeli.

### 2.5 Co się nie liczy
Bazy, woda i lawa, ruchome rzeczy (klocki, piłki, domino, pociąg, pojazdy), kule, boki niższe niż 0,5 m, ściany wyżej niż 4 m nad najbliższym oparciem, obszar poza granicą mapy oraz miejsca, do których nie da się dojść.

## 3. Wygląd

### 3.1 Kolory

| | Zieloni | Pomarańczowi |
|---|---|---|
| Farba | `#6bff3a` | `#ff6a13` |
| Żołnierzyk (z kodu) | `#3fae3a` | `#f27a1d` |
| Jasność względna farby | 0,75 | 0,32 |
| Wzór w farbie | okrągłe bąbelki | ukośne paski |

- Farby różnią się jasnością 2,2 razy, a obie postacie mają prawie tę samą (0,32 i 0,33). Różnica jasności i wzór pomagają osobom, które słabo odróżniają zieleń od pomarańczu.
- Na trawie zielona farba potrzebuje dodatkowo ciemniejszej obwódki o szerokości około 6 cm. Tę samą obwódkę mają obie drużyny.
- Świecenie własne: 0,35 koloru w dzień, 0,6 w nocy i podczas awarii.
- Najjaśniejszy kanał przed ACES nie może przekroczyć 0,9. Poświata zaczyna się przy 0,95–1,12 **(z kodu)**, więc farba nie będzie się rozlewać światłem.
- Farba przepuszcza 25% faktury podłoża, żeby było widać deski i cegły.

### 3.2 Podłoga i ściany
- **Podłoga:** szorstkość 0,45, lekki połysk, gładkie brzegi, w środku delikatny kierunek ruchu.
- **Ściany:** szorstkość 0,7, wyraźne pociągnięcia i spływy w dół długości 0,3–0,8 m. Spływy są tylko ozdobą i nie zmieniają wyniku.

### 3.3 Informacja zwrotna
- Obrys pędzla albo koło sprayu na ścianie. Pełny obrys: można malować. Przerywany: za daleko, zły kąt albo podłoga.
- Spray daje mgiełkę, pędzel krople. Limit cząsteczek jest wspólny z `js/czastki.js`.
- Wślizg zostawia smugę z kroplami po bokach, a spadochron rozprysk w kształcie gwiazdy.
- Dźwięki: mlaśnięcie pędzla, syk sprayu, chlupot przy lądowaniu, bulgot przy pustym zbiorniku.
- Dym (`G`) zasłania farbę tak samo jak postacie. Farba nie prześwituje.
- Przy ograniczonym ruchu (`prefers-reduced-motion`) nie ma błysków ani drgań kamery.

### 3.4 Woda
- W wodzie głębszej niż 5 cm nie da się malować. Ślad kończy się na brzegu.
- Kto wyjdzie z wody, przez 1 s zostawia mokre stopy zamiast farby.
- Pole zalane wodą powyżej 4 cm przez 1,5 s traci farbę i wraca do neutralnego podłoża. Na wodzie widać wtedy pianę w kolorze farby przez 2 s.
- W `washZones` typu `piana` (np. przy odpływie w wannie) farba blednie po 12 s, także bez ulewy.
- Farba nie zmienia odbić w wodzie. Mokra farba w kałuży ma szorstkość 0,2.

## 4. Zasoby, wynik i ekran

### 4.1 Zbiornik
- Jeden zbiornik 0–100. Pędzel zużywa 10 na sekundę, spray 20 na sekundę.
- Napełnianie rusza 0,4 s po puszczeniu przycisku: pędzel 40, spray 33 na sekundę.
- Po opróżnieniu narzędzie wraca do pracy dopiero przy 15. Nie ma przycisku ładowania.
- Zmiana narzędzia: klawisz `1` albo `2` w swojej bazie.

### 4.2 Wynik

`procent drużyny = suma wag jej pól / suma wag wszystkich liczonych pól × 100`

- Pole ma 0,5 × 0,5 m. Wagi trzymamy jako liczby całkowite: 2, 3 i 4 (czyli 1; 1,5 i 2).
- Mianownik jest liczony na początku meczu i się nie zmienia, także podczas ulewy.
- Suma procentów obu drużyn jest mniejsza niż 100. Reszta to niepomalowane.

**Dlaczego ściany mają mnożnik.** Bieg daje do 9,8 m²/s. Spray daje około 8,8 m²/s podczas malowania, a po doliczeniu napełniania około 5,5. Pędzel średnio około 5,6. Waga 1,5 daje ścianom 8,3–8,4 punktu na sekundę, czyli mniej więcej tyle co bieganie. Ściany mają jeszcze jedną zaletę: rywal nie zamaluje ich, przebiegając obok.

### 4.3 HUD
- Góra: zegar, a po bokach pasek i procent każdej drużyny z jednym miejscem po przecinku. Odświeżanie 4 razy na sekundę.
- Dół: narzędzie i zbiornik. Obok mana liny i dymy.
- Przy celowniku mały łuk pokazuje zbiornik, gdy spadnie poniżej 30.
- Podpowiedzi przez pierwszy mecz: „Biegaj, żeby malować podłogę” i „Ściany maluj pędzlem” (albo „sprayem”).
- Ostatnie 20 s: napis „Finałowy chlust!” i większy zegar. Ostatnie 5 s: odliczanie dźwiękiem.

### 4.4 Koniec
- Nagłówek: „Wygraliście!”, „Tym razem Pomarańczowi” albo „Remis!”.
- Procenty z jednym miejscem po przecinku. Jeśli wyglądają na równe, a wynik nie jest remisem, pokazujemy dwa miejsca, a gdy i to nie wystarcza, różnicę w m².
- Kolumny tabeli: Podłoga (m²), Ściany (m²), Rozpryski.
- Metry w tabeli to wszystko, co gracz pomalował, także potem zamalowane. Powtórzenie własnego pola się nie liczy.
- Wyróżnienia: „Najdłuższy bieg”, „Malarz ścian”, „Największy rozprysk”. Każdy gracz dostaje najwyżej jedno.

## 5. Sterowanie

| Czynność | Klawiatura | Pad (domyślnie) | Dotyk |
|---|---|---|---|
| Malowanie ścian | lewy przycisk myszy | strzał (RT) | duży przycisk „Maluj” |
| Precyzyjnie | prawy przycisk | celowanie (LT) | „Celuj” |
| Bieg, wślizg, skok | `Shift`, `C`, `Spacja` | bez zmian | bez zmian |
| Zmiana narzędzia w bazie | `1`, `2` | zmiana broni | ikona narzędzia |
| Dym, lina | `G`, `Ctrl` lub `X` | bez zmian | bez zmian |

Najmłodszym wystarczy sam ruch: bieganie bez żadnego przycisku też daje punkty drużynie.

## 6. Boty

- W każdej drużynie 3 biegaczy i 2 malarzy ścian (jeden z pędzlem, jeden ze sprayem). Gracz zajmuje miejsce biegacza.
- Mapa jest podzielona na sektory 6 × 6 m. Ocena sektora: waga pól do zdobycia ÷ (droga + 8 m). Sektor zajęty przez kolegę ma ocenę niższą o 60%.
- Biegacz jedzie pasami przez sektor i ślizga się co 4–8 s. Malarz staje 2 m (pędzel) albo 5 m (spray) od ściany.
- Nowa decyzja najwyżej co 0,5 s, boty liczone na zmianę w różnych klatkach.
- Bot nie goni rywali i nie celuje w nich.
- Trudność zmienia tylko decyzje, nie farbę: Łatwi wybierają jeden z 6 najlepszych sektorów i robią przerwy 1,5 s, Normalni jeden z 3 i 0,6 s, Trudni najlepszy bez przerw.

## 7. Losowe akcje

Częstość działa jak dotąd (Wyłączone, Rzadkie, Częste). Trwa najwyżej jedna akcja naraz, a ostatnia musi się skończyć 20 s przed końcem meczu.

| Akcja | Waga | Czas | Działanie w tym trybie |
|---|---|---|---|
| Ulewa (`ulewa`) | 3 | 35 s | Kałuże zmywają farbę. Zalewa najwyżej 15% liczonych pól |
| Deszcz dymu (`dymy`) | 2 | 25 s | Chmury zasłaniają widok, farba bez zmian |
| Awaria zasilania (`awaria`) | 2 | 25 s | Ciemno, farba świeci mocniej |
| Przeciąg (`przeciag`, nowa) | 2 | 25 s | Wiatr znosi strumień sprayu do 1,5 m i skraca zasięg do 6 m. Pędzel działa normalnie. Strzałka pokazuje kierunek |
| Niska grawitacja (`ksiezyc`) | 2 | 25 s | Wyższe skoki, większe rozpryski |
| Zrzut narzędzi (`zrzut`) | 3 | paczka 45 s | Patrz niżej |

**Zrzut** daje jedno z dwóch narzędzi na 20 s: **Szeroki wałek** (pas 2,6 m, zasięg pędzla) albo **Wielka dysza** (koło większe o 50%, zasięg 11 m). Nie zużywają zbiornika. Po czasie wraca zwykłe narzędzie. Paczki mają wygląd puszki z farbą, a nie skrzyni z bronią.

**Wyłączone w tym trybie:** `snieg` (przykryłby farbę, a zaspy topnieją dłużej niż trwa reszta meczu), `cukier` (słabo widać farbę), `sok` (plamy myliłyby się z farbą), `magnes` (dotyczy sieci), `szczyt` (zamyka przejścia).

Obecna ulewa wzbiera 86 s i opada 100 s **(z kodu)**. W tym trybie potrzebuje własnych czasów: wzbiera 12 s, trzyma 8 s, opada 15 s.

## 8. Mapy

### 8.1 Kontrakt
Domyślnie wszystko wylicza się z kolizji. Moduł mapy wpisuje tylko wyjątki.

```
kolizja.floorPaintable : true | false | brak (automatycznie)
kolizja.wallPaintable  : true | false | brak (automatycznie)

cur.farbka = {
  footprintScale : liczba,
  spawns    : [ { x, z, r }, { x, z, r } ],        // brak = Tryb.spots().base i r = 6
  washZones : [ { x, z, rx, rz, typ } ],           // typ: 'woda' | 'piana'
  wylacz    : [ { x0, z0, x1, z1, y0, y1 } ]       // miejsca bez punktów
}
```

Istniejące `cur.spawns` to miejsca powrotu z innych trybów. Zostaje bez zmian, a strefy farbki siedzą osobno w `cur.farbka.spawns`.

Automatycznie: kolizja ruchoma, pływająca albo `ghost` ma obie flagi na `false`; `sph` też; `ramp` tylko podłoga; `oneway` tylko góra.

### 8.2 Powierzchnie i skala

Pomiar **(zmierzony, siatka 0,5 m)**: teren i wierzchy do 14 m, bez baz i wody. Nie obejmuje ramp ani sprawdzenia, czy na dany wierzch da się wejść, więc liczba podłogi po wdrożeniu się zmieni. `footprintScale` = √(podłoga ÷ 8500), w granicach 0,75–1,2.

| Mapa | Podłoga m² | Ściany do 2,4 m | Ściany 2,4–4 m | `footprintScale` | Podłoga w wyniku | Szacowane pokrycie podłogi |
|---|---|---|---|---|---|---|
| Pokój dziecięcy | 11 572 | 4 321 | 1 637 | 1,17 | 54% | 62% |
| Sklep ze słodyczami | 9 285 | 3 369 | 1 727 | 1,05 | 52% | 66% |
| Wyspa wulkanu | 8 385 | 3 111 | 1 156 | 0,99 | 55% | 68% |
| Osiedle domków | 11 065 | 5 272 | 1 146 | 1,14 | 52% | 63% |
| Leśne jezioro | 9 021 | 2 839 | 674 | 1,03 | 62% | 66% |
| Baśniowe miasto | 11 266 | 3 959 | 1 475 | 1,15 | 56% | 62% |
| Forteca w Piaskownicy | 4 292 | 3 770 | 1 190 | 0,75 | 35% | 81% |
| Miasteczko na dywanie | 8 465 | 3 986 | 911 | 1,00 | 52% | 68% |
| Bitwa w wannie | 4 641 | 2 776 | 1 505 | 0,75 | 39% | 79% |
| Bitwa w ogródku | 6 380 | 2 140 | 527 | 0,87 | 60% | 73% |
| Bitwa na łóżku | 6 533 | 3 556 | 886 | 0,88 | 48% | 72% |

Pokrycie to szacunek dla obu drużyn razem: 6 biegaczy maluje przez 70% czasu, 4 malarzy przebiega 30% czasu, a ślady się nakładają. Cel po strojeniu: 55–85% podłogi na każdej mapie.

### 8.3 Strefy zmywania
Wymagane tam, gdzie jest woda: sklep (karmel), wulkan (morze), osiedle (rzeka), jezioro, wanna i ogród. Na pozostałych działa sama ulewa.

### 8.4 Małpi gaj
Pomiar dał tu tylko 651 m² podłogi i 169 m² ścian, bo większość mapy to siatki, liny i kule, a boty chodzą po grafie platform. Zanim mapa wejdzie do trybu, potrzebuje osobnych zasad dla siatek i lin. Do tego czasu nie pojawia się w podmenu.

## 9. Architektura

### 9.1 Podział na pliki

| Plik | Zadanie |
|---|---|
| `js/farba.js` (nowy) | Pola, właściciele, liczenie wyniku, wysyłanie farby na kartę graficzną, wygląd. Nie zna zasad meczu |
| `js/farbka.js` (nowy) | Zasady: ruch, narzędzia, zbiornik, chlapnięcie, HUD, boty, koniec |
| `js/tryby.js` | Wpis `TRYBY.farbka` i moduł w `Tryb.modul` |
| `js/gra.js` | Wpis `EKRANY.farbka`, karta `do-farbka`, wywołania w ruchu i lądowaniu |
| `js/grafika.js` | Wariant materiału z farbą |
| `js/akcje.js` | Wagi i czasy dla trybu, nowa akcja `przeciag` |
| `js/zolnierz.js` | Modele pędzla, sprayu, wałka i dyszy |
| `index.html`, `sw.js`, `README.md` | Nowe pliki i podmenu |

**Najpierw porządek.** `js/gra.js` sprawdza `Tryb.motyle` 23 razy, zwykle w znaczeniu „tu nie ma broni”. Przed dodaniem trybu trzeba to zamienić na cechy trybu, inaczej każde z tych miejsc dostanie drugi warunek:

```
Tryb.cechy = { bron, zycie, dron, dym, tarcze, celownik, akcje }   // wartości true/false
```

### 9.2 Dane

```
Farba.pola    : lista pól { komorka, rodzaj: podloga|sciana, waga: 2|3|4 }
Farba.stan    : Uint8 na pole: 0 puste, 1–2 Zieloni (warstwy), 3–4 Pomarańczowi (warstwy)
Farba.suma    : [ zieloni, pomarańczowi ], liczby całkowite zmieniane razem ze stanem
Farba.calosc  : mianownik
zawodnik      : { narzedzie, zbiornik, m2Podlogi, m2Scian, rozpryski, chlapniety, odporny }
```

- Pól jest około 36–70 tysięcy na mapę **(zmierzone)**, więc stan zajmuje najwyżej 70 KB.
- Suma zmienia się przy każdej zmianie pola. Wyniku nigdy nie liczymy z obrazu na karcie graficznej.
- Lista pól powstaje raz na mapę przy pierwszym meczu, w porcjach po 8 ms, i zostaje w pamięci.
- Dostępność pól ustala istniejące szukanie zakamarków (`zakamarki()`) i zasięg skoku oraz wspinania.

### 9.3 Obraz farby
Mapy są posklejane w duże siatki bez własnych współrzędnych, a materiały już znają pozycję w świecie (`vWP`). Dlatego farba siedzi w **teksturze 3D w układzie świata**:

- Obszar: x od −60 do 60, z od −54 do 45, y od −2 do 14.
- Dwa kanały: podłoga i ściana. W każdym 128 znaczy brak farby, więcej to Zieloni, mniej to Pomarańczowi. Wygładzanie daje wtedy wąską neutralną przerwę między kolorami.
- Punkt odczytu jest odsunięty od powierzchni o pół komórki wzdłuż normalnej. Dzięki temu dwie strony cienkiej ściany i dwie strony kładki mają osobne kolory.
- Brzegi rozbija szum, który gra już ma (`uSzum`), więc nie widać kwadratów.

| Jakość | Komórka obrazu | Rozmiar | Pamięć |
|---|---|---|---|
| niska, średnia | 0,5 m | 240 × 32 × 198 | 3,0 MB |
| wysoka, ultra | 0,25 m | 480 × 64 × 396 | 24,3 MB |

- Pola do liczenia wyniku mają zawsze 0,5 m, więc jakość grafiki nie zmienia wyniku.
- WebGL2 gwarantuje tekstury 3D tylko do 256 na bok. Gdy karta pozwala na mniej niż 480, gra bierze komórkę 0,5 m.
- Bez WebGL2 karta trybu jest wyszarzona z napisem „Ten tryb wymaga nowszej przeglądarki”.
- Wysyłane są tylko zmienione kostki 16 × 16 × 16, najwyżej 64 KB na klatkę. Reszta czeka w kolejce. W Three.js 0.160 trzeba do tego użyć `copyTextureToTexture3D`, co sprawdza etap 0.

**Pułapka: farba na żołnierzykach.** Postacie i mapa dzielą materiały, a farba zależy od pozycji w świecie, więc buty zabarwiłyby się od podłogi. Na czas trybu nieruchome siatki mapy dostają kopię materiału z farbą. Postacie i ruchome rzeczy zostają przy starym. Po trybie materiały wracają, więc inne tryby nie płacą za farbę nic.

### 9.4 Kolejność w klatce
1. Ruch postaci (jak dotąd).
2. Farba z ruchu, potem z narzędzi. Kolejność zawodników zmienia się co klatkę, żeby żadna drużyna nie miała pierwszeństwa.
3. Zmywanie, 4 razy na sekundę.
4. Wynik i HUD.
5. Wysłanie zmienionych kostek.
6. Rysowanie.

### 9.5 Restart i czyszczenie
Start meczu, powrót do menu, zmiana mapy i zmiana trybu wywołują jedno `Farba.czysc()`: zeruje stan, sumy, statystyki, zbiorniki, kolejkę kostek i cząsteczki oraz czyści teksturę. Zmiana mapy lub trybu zwalnia też teksturę i oddaje materiały.

### 9.6 Budżet

| Co | Limit |
|---|---|
| Czas procesora na farbę, 10 postaci | 1 ms na klatkę |
| Czas karty na farbę, jakość wysoka | 1,5 ms przy 1080p |
| Spadek FPS względem Laserów na tej samej mapie | najwyżej 5% |
| Pierwsze przygotowanie mapy | najwyżej 400 ms łącznie, bez przycięcia ponad 50 ms |
| Czyszczenie | najwyżej 30 ms |

To cele. Nie były jeszcze mierzone.

## 10. Przypadki brzegowe

| Sytuacja | Zachowanie |
|---|---|
| Dwie drużyny malują to samo pole w jednej klatce | Wygrywa ostatnia w kolejności klatki, potem działa blokada 0,3 s |
| Krawędź dwóch ścian | Każda ściana ma własne pola. Narzędzie maluje obie, jeśli obie są zwrócone do gracza |
| Wewnętrzny narożnik | Kolor może zajść na drugą ścianę o najwyżej pół komórki, wynik się nie zmienia |
| Patrzenie wzdłuż ściany | Powyżej 80° nic się nie maluje, obrys jest przerywany |
| Ściana za szybą albo siatką | Szyba zatrzymuje farbę, a siatka ją przepuszcza |
| Ruchomy klocek stoi na polu | Pole zostaje w wyniku. Farba pod klockiem się nie zmienia |
| Klocek zasłania ścianę | Ściana czeka, aż klocek się odsunie |
| Karta przeglądarki w tle | Zegar stoi, zbiornik też |
| Utrata obrazu WebGL | Tekstura odtwarza się ze `stan` |
| Zmiana jakości w trakcie meczu | Tekstura powstaje od nowa ze `stan`, wynik bez zmian |
| Nikt nic nie pomalował | 0,0% do 0,0%, remis |

## 11. Testy akceptacyjne

**Zasady**
1. Bieg, sprint, wślizg i lądowanie wzdłuż ściany nie zmieniają żadnego pola ściany.
2. Pędzel i spray skierowane w podłogę nie zmieniają żadnego pola podłogi.
3. Bieg po kładce nie maluje podłogi pod nią, na każdej mapie z kładką.
4. Ta sama trasa przy 30 i 144 FPS daje wynik różny o najwyżej 2%.
5. Druga strona cienkiej ściany zostaje pusta.
6. W żadnym momencie nie można użyć lasera, sieci ani zobaczyć drona, baterii i tarczy.
7. Chlapnięcie trwa 0,6 s i nie powtarza się wcześniej niż po 4 s odporności.
8. Rywal nie wchodzi do bazy, a pole bazy zawsze jest puste.

**Wynik**
9. Suma zmieniana na bieżąco równa się sumie policzonej od nowa ze `stan`, sprawdzane co sekundę w meczu botów.
10. Ulewa zmienia licznik, a mianownik nie.
11. Równe sumy dają „Remis!”, różnica jednego pola daje zwycięzcę i widać ją na ekranie.
12. Zmiana jakości grafiki w trakcie meczu nie zmienia wyniku.

**Mapy, dla każdej z 11**
13. Trzyminutowy mecz botów: pokryte 55–85% podłogi i co najmniej 15% ścian.
14. Po zamianie stron drużyn średnia różnica z 10 meczów nie przekracza 5 punktów procentowych.
15. Boty utknięte przez najwyżej 1% czasu, brak `NaN`.
16. Każde liczone pole ma widoczną powierzchnię: zdjęcie mapy z wszystkimi polami pomalowanymi nie pokazuje dziur ani farby w powietrzu.

**Wygląd**
17. Zrzuty w dzień, w nocy, w dymie i w cieniu, z ACES i bez: obie farby da się odróżnić od podłoża i od siebie, także w symulacji słabego widzenia barw.
18. Żołnierzyk stojący na farbie nie zmienia koloru.
19. Farba nie uruchamia poświaty.

**Porządek i wydajność**
20. Pięć restartów z rzędu: czysta mapa, pamięć nie rośnie.
21. Po wyjściu z trybu Lasery, Sieci i Łapanie motyli wyglądają i działają jak przed wejściem.
22. Budżet z punktu 9.6 na komputerze i telefonie.
23. Podmenu działa myszą, padem i dotykiem, a tryb uruchamia się bez internetu.

## 12. Kolejność wdrożenia

| Etap | Zakres | Gotowe, gdy |
|---|---|---|
| 0. Próba | Tekstura 3D na jednej mapie, wysyłanie kostek, pomiar czasu | Budżet spełniony. Jeśli nie, na wszystkich jakościach zostaje komórka 0,5 m |
| 1. Porządek | `Tryb.cechy` zamiast `Tryb.motyle`, bez zmian w grze | Wszystkie obecne tryby działają jak wcześniej |
| 2. Podłoga | Pola, ślady, wynik, HUD, podmenu, pokój dziecięcy | Testy 1, 3, 4, 8, 9 |
| 3. Ściany | Pędzel, spray, zbiornik, warstwy, chlapnięcie | Testy 2, 5–7 |
| 4. Boty i mapy | Role, sektory, flagi, 11 map | Testy 13–16 |
| 5. Akcje i woda | Zmywanie, przeciąg, zrzuty | Test 10 |
| 6. Wykończenie | Wygląd, dźwięki, tabela, telefon, pad | Pozostałe testy |

Etapy 0 i 1 nie dodają niczego widocznego dla gracza. Pierwsza grywalna wersja jest po etapie 2.
