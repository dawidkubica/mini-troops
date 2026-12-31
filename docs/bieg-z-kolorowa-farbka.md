# Bieg z kolorową farbką: specyfikacja do wdrożenia

Stan kodu: wersja 2.34 oraz menu z osobnymi trybami. Liczby oznaczone **(zmierzone)** pochodzą z uruchomionej gry, **(z kodu)** z plików, a **(start)** to wartości początkowe do dostrojenia w meczach botów. Wszystkie etapy (0–6) są zrobione: tryb ma kartę, podmenu i działa na 11 mapach, a maluje się podłogę i ściany. Co dokładnie działa, opisuje punkt 12.1.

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
| Zasięg | 2,6 m | do 9 m |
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
Bazy, woda i lawa, ruchome rzeczy (klocki, piłki, domino, pociąg, pojazdy), kule, boki niższe niż 0,5 m, ściany wyżej niż 4 m nad najbliższym oparciem, obszar poza granicą mapy ściany w szparach węższych niż 0,9 m oraz miejsca, do których nie da się dojść.

## 3. Wygląd

### 3.1 Kolory

| | Zieloni | Pomarańczowi |
|---|---|---|
| Farba | `#6bff3a` | `#ff8a1c` |
| Żołnierzyk (z kodu) | `#3fae3a` | `#f27a1d` |
| Jasność względna farby | 0,75 | 0,40 |
| Wzór w farbie | okrągłe bąbelki | ukośne paski |

- Farby różnią się jasnością 1,8 raza, a obie postacie mają prawie tę samą (0,32 i 0,33). Różnica jasności i wzór pomagają osobom, które słabo odróżniają zieleń od pomarańczu.
- Próba pokazała, że zielona farba ginie na trawie. Dlatego w tym trybie niepomalowane powierzchnie są przygaszone (55% nasycenia, 86% jasności), a brzeg farby jest trochę ciemniejszy.
- Świecenie własne: 0,35 koloru w dzień, 0,6 w nocy i podczas awarii.
- Jasność farby przed ACES jest łagodnie ograniczona do 0,95. Bez tego w słońcu włączała poświatę i zalewała cały obraz.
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
- Farba nie zmienia odbić w wodzie. Farba w płytkiej kałuży błyszczy, bo nad nią leży gładka tafla wody.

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
- Trudność zmienia tylko decyzje, nie farbę: Łatwi wybierają jeden z 6 najlepszych kierunków i robią przerwy 1,6 s co dwa biegi, Normalni jeden z 3 i 0,6 s co cztery, Trudni najlepszy bez przerw. Malarze na niższych poziomach dłużej zastanawiają się nad każdym polem.
- Poziom dotyczy tylko rywali gracza. Koledzy z jego drużyny zawsze grają jak Normalni.
- Bot, który przez 5 s stoi, choć powinien iść, wraca do bazy.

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

FARBKA_MAPY[id mapy] = {            // js/farbka-mapy.js
  footprintScale : liczba,           // brak = z powierzchni, punkt 8.2
  wylacz   : [ [x0, z0, x1, z1] ],   // prostokąty, w których nic się nie liczy
  sciany   : [ [x, y, z, od, do] ],  // kolizje, przy których nie widać ściany; od, do = zakres wysokości, brak = cała
  podlogi  : [ [x, y, z] ],          // kolizje, przy których nie widać wierzchu
}
```

Wyjątki siedzą w jednym pliku, a nie w modułach map, bo listy powstały z pomiaru i łatwo je policzyć od nowa. Kolizję wskazuje jej środek zaokrąglony do 0,1 m, więc po przesunięciu rzeczy na mapie trzeba poprawić wpis.

Bazy to `Tryb.spots().base` i promień 6 m, osobne strefy startu nie były potrzebne. Strefy zmywania to `piana` w `js/farbka-mapy.js`.

Automatycznie: rzeczy ruchome i pływające, domino, kolizje niewidzialne i `sph` nie mają pól; `ramp` ma tylko podłogę, a `oneway` tylko górę. Teren przy krawędzi stromej ponad 45° i brzeg lawy też nie mają pól.

**Dojście.** Od baz rozchodzi się szukanie przejść: krok w bok, zeskok, podskok na 2 m i wspinanie po tym, po czym gra pozwala się wspinać. Pola, do których nic nie prowadzi, znikają z mianownika. Miejsca dostępne tylko liną z hakiem albo z trampoliny (blat biurka, półki, wysokie dachy) nie liczą się i nie dają się malować.

### 8.2 Powierzchnie i skala

Zmierzone po etapie 4, 10 meczów botów na poziomie Normalni na każdej mapie. Podłoga i ściany to pola liczone do wyniku. `footprintScale` = √(podłoga ÷ 8500), w granicach 0,75–1,2; forteca ma wpisane 0,9.

| Mapa | Podłoga m² | Ściany m² | `footprintScale` | Pokryta podłoga | Pokryte ściany | Średnia różnica drużyn |
|---|---|---|---|---|---|---|
| Pokój dziecięcy | 9 450 | 3 937 | 1,05 | 68–71% | 28–43% | 1,3 |
| Sklep ze słodyczami | 8 528 | 3 293 | 1,00 | 63–67% | 28–53% | 0,9 |
| Wyspa wulkanu | 6 785 | 1 722 | 0,89 | 60–66% | 18–31% | 2,2 |
| Osiedle domków | 11 171 | 4 376 | 1,15 | 58–62% | 15–29% | 1,2 |
| Leśne jezioro | 8 633 | 2 431 | 1,01 | 68–74% | 17–22% | 0,4 |
| Baśniowe miasto | 6 318 | 3 709 | 0,86 | 70–77% | 34–48% | 0,2 |
| Forteca w Piaskownicy | 4 271 | 2 594 | 0,90 | 58–60% | 27–44% | 1,3 |
| Miasteczko na dywanie | 8 331 | 3 934 | 0,99 | 65–69% | 21–28% | 0,7 |
| Bitwa w wannie | 3 178 | 668 | 0,75 | 64–69% | 21–45% | 2,5 |
| Bitwa w ogródku | 6 298 | 1 548 | 0,86 | 71–74% | 30–41% | 1,7 |
| Bitwa na łóżku | 6 285 | 2 718 | 0,86 | 61–65% | 24–30% | 1,4 |

### 8.3 Strefy zmywania
Wymagane tam, gdzie jest woda: sklep (karmel), wulkan (morze), osiedle (rzeka), jezioro, wanna i ogród. Na pozostałych działa sama ulewa.

Każda z tych map ma 2 albo 4 strefy piany o promieniu 3 m przy brzegu, dobrane parami tak, żeby obie drużyny miały do nich podobnie daleko (różnica do 2,2 m).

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

**Porządek (zrobiony).** Gra pyta o cechy trybu, a nie o jego nazwę. Cechy są opisane w `js/tryby.js`:

```
TRYBY[id].cechy = { bron, narzedzia, zycie, dron, dym, akcje, noc, wybuchy, slizgBotow, tlo, muzyka }
Tryb.cechy      // cechy trwającego trybu; zanim tryb wystartuje, zwykłe zasady wojska
```

Gdy `bron` jest wyłączona, przycisk strzału woła `uzyj(s)` modułu trybu, a ładowanie `odloz(s)`. Cecha `narzedzia` (tylko farbka) włącza trzymanie strzału, celowanie i zmianę narzędzia. Farbka potrzebuje: `narzedzia` włączone, `bron`, `zycie`, `dron` i `wybuchy` wyłączone, `dym`, `akcje`, `noc` i `slizgBotow` włączone. HUD, tabela wyników i podmenu są osobne dla każdego trybu, więc farbka doda własne.

### 9.2 Dane

```
Farba.pola    : lista pól { komorka, rodzaj: podloga|sciana, waga: 2|3|4 }
Farba.stan    : Uint8 na pole: 0 puste, 1–2 Zieloni (warstwy), 3–4 Pomarańczowi (warstwy)
Farba.suma    : [ zieloni, pomarańczowi ], liczby całkowite zmieniane razem ze stanem
Farba.calosc  : mianownik
zawodnik      : { narzedzie, zbiornik, m2Podlogi, m2Scian, rozpryski, chlapniety, odporny }
```

- Pól jest 32–75 tysięcy na mapę **(zmierzone)**, więc stan zajmuje najwyżej 75 KB.
- Suma zmienia się przy każdej zmianie pola. Wyniku nigdy nie liczymy z obrazu na karcie graficznej.
- Lista pól powstaje raz na mapę przy pierwszym meczu, w porcjach po 8 ms, i zostaje w pamięci.
- Dostępność pól ustala istniejące szukanie zakamarków (`zakamarki()`) i zasięg skoku oraz wspinania.

### 9.3 Obraz farby
Mapy są posklejane w duże siatki bez własnych współrzędnych, a materiały już znają pozycję w świecie (`vWP`). Dlatego farba siedzi w **teksturze 3D w układzie świata**:

- Obszar: x od −60 do 60, z od −54 do 45, y od −2 do 14.
- Komórka ma 0,5 m na każdej jakości, czyli 240 × 32 × 198 i 6 MB na karcie. Próba z komórką 0,25 m wyglądała gorzej (schodkowe brzegi) i zajmowała 8 razy więcej.
- Trzy kanały: podłoga, ściany zwrócone wzdłuż X i ściany zwrócone wzdłuż Z. Z jednym kanałem na ściany farba przechodziła w narożnikach na sąsiednią ścianę.
- W kanale 128 znaczy brak farby, więcej to Zieloni, mniej to Pomarańczowi.
- Punkt odczytu jest odsunięty od powierzchni o całą komórkę. Dzięki temu dwie strony cienkiej ściany i kładki mają osobne kolory.
- Każda komórka należy do najbliższego pola. Przypisanie liczy się raz na mapę. Dzięki temu 99,9% pól pokazuje własny kolor i żadne nie pokazuje obcego **(zmierzone)**.
- Brzegi rozbija szum, który gra już ma (`uSzum`), więc nie widać kwadratów.
- WebGL2 gwarantuje tekstury 3D do 256 na bok, więc rozmiar pasuje na każde urządzenie z WebGL2. Bez niego karta trybu jest wyszarzona z napisem „Ten tryb wymaga nowszej przeglądarki”.
- Wysyłane są tylko zmienione fragmenty kostek 16 × 16 × 16, najwyżej 64 KB na klatkę. Robi to bezpośrednio `texSubImage3D`.
- Materiały z farbą kompilują się przed meczem (`compileAsync`). Bez tego pierwsza klatka trwała 1,5 s, z tym 7–13 ms.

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

### 9.6 Budżet i wyniki próby

Pomiar na Radeonie RX 6800 XT w 1920 × 1080: pokój na „niskiej” i „wysokiej”, osiedle na „ultra”, baśniowe miasto na „średniej”, ogród na „wysokiej”.

| Co | Limit | Zmierzone |
|---|---|---|
| Procesor: malowanie i wysyłanie, 10 biegnących i 4 malujące ściany | 1 ms na klatkę | średnio 0,1–0,15 ms, najgorzej poniżej 1,2 ms |
| Karta graficzna | 1,5 ms na klatkę | 0–0,35 ms |
| Wysłane dane | 64 KB na klatkę | najwyżej 7,6 KB |
| Przygotowanie pól mapy | 400 ms | 130–260 ms, ale jednym ciągiem |
| Kompilacja materiałów | w tle, przed meczem | 350–460 ms, bez zatrzymań ponad 10 ms |
| Czyszczenie | 30 ms | 0,3 ms bez ponownego wysłania tekstury na kartę |

**Zostaje do zrobienia:**
- Przygotowanie pól odbywa się przy wejściu do podmenu i zatrzymuje tam obraz na 0,13–0,26 s, poza meczem.
- W ogrodzie farba wydłuża pracę karty o około 10%. Przy 60 klatkach na sekundę tego nie widać, ale na słabym telefonie może. **Telefon nie był mierzony.**

## 10. Przypadki brzegowe

| Sytuacja | Zachowanie |
|---|---|
| Dwie drużyny malują to samo pole w jednej klatce | Wygrywa ostatnia w kolejności klatki, potem działa blokada 0,3 s |
| Krawędź dwóch ścian | Każda ściana ma własne pola. Narzędzie maluje obie, jeśli obie są zwrócone do gracza |
| Wewnętrzny narożnik | Ściany mają osobne kanały, więc kolor nie przechodzi. Wyjątek to okrągłe i ukośne ściany, najwyżej o jedną komórkę |
| Patrzenie wzdłuż ściany | Powyżej 80° nic się nie maluje, obrys jest przerywany |
| Ściana za szybą albo siatką | Szyba zatrzymuje farbę, a siatka ją przepuszcza |
| Ruchomy klocek stoi na polu | Pole zostaje w wyniku. Farba pod klockiem się nie zmienia |
| Klocek zasłania ścianę | Ściana czeka, aż klocek się odsunie |
| Karta przeglądarki w tle | Zegar stoi, zbiornik też |
| Utrata obrazu WebGL | Tekstura odtwarza się ze `stan` |
| Zmiana jakości w trakcie meczu | Materiały kompilują się od nowa, tekstura i wynik bez zmian |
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
| 0. Próba (**zrobiona**) | Tekstura 3D, wysyłanie kostek, wygląd, pomiar czasu | Budżet spełniony na komputerze |
| 1. Porządek (**zrobiony**) | `Tryb.cechy` zamiast `Tryb.motyle`, bez zmian w grze | 33 mecze przed zmianą i po niej identyczne co do klatki |
| 2. Podłoga (**zrobiona**) | Pola, ślady, wynik, HUD, podmenu, pokój dziecięcy | Testy 1, 3, 4, 8, 9 zdane |
| 3. Ściany (**zrobiona**) | Pędzel, spray, zbiornik, warstwy, chlapnięcie, ściany w mianowniku wyniku | Testy 2, 5–7 zdane |
| 4. Boty i mapy (**zrobione**) | Role, sektory, flagi, 11 map | Testy 13–16 zdane |
| 5. Akcje i woda (**zrobione**) | Losowe akcje w podmenu, zmywanie, przeciąg, zrzuty | Test 10 zdany |
| 6. Wykończenie (**zrobione**) | Wygląd, dźwięki, tabela z wyróżnieniami, kamera z góry na koniec, telefon, pad | Pozostałe testy zdane, z wyjątkiem pomiaru na prawdziwym telefonie |

### 12.1 Stan po etapie 6

**Działa:** karta i podmenu (mapa, narzędzie, przeciwnicy, „Graj”), ślady na podłodze i rozpryski, malowanie ścian pędzlem i sprayem, zbiornik, dwie warstwy farby, chlapnięcie, obrys na ścianie, bazy z granicą, procenty na żywo z podłogi i ścian, Finałowy chlust, tabela, ekran końca. W tle podmenu boty malują na podglądzie.

**Doprecyzowane przy pisaniu:**
- Spray działa też bliżej niż 2 m, z najwęższym śladem. Wymóg odejścia od ściany byłby dla dzieci niezrozumiały.
- Zbiornik zużywa się zawsze, gdy narzędzie pracuje, także bez trafienia w ścianę.
- Narzędzie zmienia się w swojej bazie: `1`, `2`, kółko myszy, zmiana broni na padzie albo przycisk na ekranie dotykowym, widoczny tylko w bazie. Wybór się zapisuje.
- Przerywany obrys widać na ścianach do 14 m, a na podłodze tylko podczas trzymania strzału, żeby nie migał przy bieganiu.
- Pola na innej ścianie niż trafiona, na przykład za słupkiem, maluje się tylko wtedy, gdy postać je widzi.
- Wślizg ma w tym trybie zawsze tę samą prędkość. Wcześniej zależała od broni wybranej w Laserach.

**Boty już teraz:** w każdej drużynie trzech biega, jeden maluje ściany pędzlem i jeden sprayem. Ściany są podzielone na kawałki około 3 m, a malarz wybiera kawałek z największą wagą wolnych pól na metr drogi. Biegacz wybiera prosty bieg z największą liczbą nowych pól na metr, a sektory służą do znalezienia dalszego miejsca, gdy wokół wszystko jest już zamalowane.

**Inaczej niż w docelowym opisie:**
- Działa 11 map (`FARBKA.mapy`), bez Małpiego gaju. Kto miał go wybranego, po wyjściu z trybu dostaje go z powrotem.
- Pola mapy przygotowują się w całości przy wejściu do podmenu albo przy zmianie mapy, a nie w porcjach. Dzięki temu „Graj” nie zatrzymuje już obrazu na długo.

**Wykończenie (etap 6):**
- Spływy na ścianach są tylko rysowane: w większości pionowych pasków farba schodzi 0,3–0,8 m niżej. Wynik liczą pola, więc spływy go nie zmieniają. Na ścianach widać też poziome pociągnięcia.
- Lądowanie na spadochronie zostawia koło z siedmioma promieniami, zwykły skok samo koło.
- Po 0:00 przez 4 s widać mapę z góry i rosnące paski (`zGory`, `podsumowanie`, `kameraZGory` w `js/gra.js`). Po 0,8 s można to pominąć dowolnym klawiszem, przyciskiem pada albo dotknięciem. Dłuższy pasek należy do zwycięzców i zawsze dochodzi do końca. Na telefonie trzymanym pionowo mapa jest obrócona.
- Wyróżnienia (`Farbka.wyroznienia`): „Malarz ścian”, „Największy rozprysk”, „Najdłuższy bieg”. Kto jest najlepszy w kilku rzeczach, dostaje tę, w której wygrywa najwyraźniej. Najdłuższy bieg to droga bez skoku i bez wejścia do bazy.
- Podpowiedzi znikają na stałe po pierwszym całym meczu, w którym gracz pomalował co najmniej 30 m² (`fGral` w zapisie).
- Na ekranie dotykowym zbiornik widać jako pierścień przycisku „Maluj”, a pod napisem jest nazwa narzędzia.
- Na padzie narzędzie zmienia też przycisk ładowania. Pad drży przy rozprysku, chlapnięciu, pustym zbiorniku i na Finałowy chlust.
- Materiały akcji kompilują się w tle podmenu (`Akcje.podgrzej`), a nie w pierwszej klatce meczu.
- Przy włączonym w systemie ograniczeniu ruchu kamera się nie trzęsie, a widok z góry stoi i od razu pokazuje wynik.

**Zmierzone w etapie 6:**

| Co | Wynik |
|---|---|
| Najdłuższa klatka po „Graj” w pierwszym meczu | 160 ms (przedtem 1330 ms) |
| Pamięć karty po 5 restartach | bez zmian (test 20) |
| Pozostałe tryby, 18 meczów | przebieg identyczny jak przed zmianą (test 21) |
| Mecze botów, 22 na 11 mapach | boty utknięte 0–0,7% czasu, sumy zgodne |
| Utrata grafiki w trakcie meczu | farba wraca, mecz trwa dalej |
| Bez internetu | podmenu i mecz działają (test 23) |
| Noc, dym, niska jakość, zaburzenia widzenia barw | zdjęcia obejrzane, kolory drużyn da się odróżnić (test 17) |

Dźwięki sprawdzono tylko technicznie, bez odsłuchu. Telefon był wyłącznie symulowany (812 × 375 i 375 × 812), więc jego wydajność nadal nie jest zmierzona.

**Akcje i woda (etap 5):**
- „Losowe akcje” w podmenu to to samo ustawienie co w Laserach i Sieciach. Pierwsza akcja przychodzi po 18–28 s, a losowana jest tylko taka, która skończy się 20 s przed końcem meczu. Przy zrzucie liczy się też 20 s działania narzędzia.
- Poziom wody w ulewie jest liczony osobno dla mapy, tak żeby zalała najwyżej 15% liczonych pól. Na polu pod wodą nie da się malować, a boty je omijają.
- Podczas przeciągu Wielka dysza sięga 7,5 m. Strzałka obraca się razem z kamerą. Boty częściowo poprawiają na wiatr.
- Po wiadro ze zrzutu biegnie najwyżej dwóch botów z drużyny i tylko z odległości do 28 m. Bot z dużym narzędziem maluje ściany.
- W czasie działania wałka albo dyszy nie zmienia się narzędzia.

**Zmierzone w etapie 5:**

| Co | Wynik |
|---|---|
| Ulewa na 11 mapach | zalewa 10,6–14,6% pól, zmywa farbę, mianownik bez zmian (test 10) |
| Suma po zmywaniu, policzona od nowa | zgodna co sekundę |
| Mecze botów, akcje częste i rzadkie, 32 mecze | wszystkie akcje skończone co najmniej 21 s przed końcem, boty utknięte 0–0,3% czasu |
| Wałek | ściana z 2 m tak, z 3 m nie; do 37 pól naraz (pędzel 11) |
| Wielka dysza | ściana z 10,5 m tak; zbiornik się nie zmienia, po 20 s wraca zwykłe narzędzie |
| Skok z 5 m | zwykle 7,5 m², przy niskiej grawitacji 13,5 m² |
| Pozostałe tryby, 18 meczów | przebieg identyczny jak przed zmianą |

Pierwsza klatka pierwszego meczu w Laserach i Sieciach po uruchomieniu gry trwa około 1,2 s, bo gra przygotowuje wtedy materiały akcji. W tym trybie naprawił to etap 6.

**Zmierzone w pokoju (przed etapem 5):**

| Co | Wynik |
|---|---|
| Mecz botów po 2 minutach | podłoga 49–55%, ściany 23–29%, wynik od 18% : 19% do 20% : 23% |
| Suma na bieżąco i policzona od nowa | zgodna co sekundę, w bazach 0 pól |
| Narzędzie w podłogę, 120 prób | 0 zmienionych pól podłogi (test 2) |
| Cienkie ściany, 32 próby | druga strona zawsze pusta (test 5) |
| Broń, bateria, dron i tarcza na ekranie | nie pojawiają się (test 6) |
| Chlapnięcie przy ciągłym strumieniu | trwa 0,6 s, następne po 4,65 s (test 7) |
| Zbiornik | pędzel 10,0 s, spray 5,0 s, działa znowu po 0,8–0,9 s |
| Krok gry | średnio 0,5 ms |
| Wejście do podmenu | zatrzymuje obraz na około 0,37 s, „Graj” na około 0,08 s |

**Zmierzone na mapach** (pokrycie i różnice drużyn: tabela w 8.2):

| Co | Wynik |
|---|---|
| Boty utknięte, dwa mecze na mapę | 0–0,4% czasu, brak `NaN` (test 15) |
| Pola bez widocznej powierzchni | podłoga 0–2%, ściany 0,6–6,5% (najwięcej na dywanie i osiedlu, głównie szczeliny i krawędzie); na zdjęciach map bez dziur i bez farby w powietrzu (test 16) |
| Poziom przeciwników, 4 mapy po jednym meczu | Łatwi: gracz wygrywa o 9–17 punktów procentowych, Normalni: równo, Trudni: rywale wygrywają o 4–9 |
| Krok gry | średnio 0,45–0,85 ms, najdłuższy 14 ms |
| Zmiana mapy w podmenu | 0,4–0,8 s |

Test 14 zmierzono bez zamiany stron: obie drużyny grały tak samo, więc średnia różnica z 10 meczów pokazuje przewagę strony.
