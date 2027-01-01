# Mini Troops: Laser Tag

Kolorowa gra 3D dla dzieci, bez przemocy: laser tag plastikowych żołnierzyków, 5 na 5, na dwunastu bajkowych mapach. Na starcie wybiera się jeden z trybów i każdy ma własne podmenu:

- **Lasery:** trafiony jest tylko znokautowany, a dron odwozi go na start.
- **Sieci:** przeciwników owija się siecią, a kolegów można uwolnić.
- **Łapanie motyli:** spokojna wyprawa bez wojska.
- **Bieg z kolorową farbką:** drużyny malują podłogę bieganiem, a ściany pędzlem albo sprayem. Wygrywa większa zamalowana część. Działa na wszystkich mapach oprócz Małpiego gaju.
- **Listonosz:** drużyny zanoszą paczki do swojej skrzynki, a kurierów rywali zatrzymuje się laserem albo siecią.
- **Porządek w pokoju:** spokojne sprzątanie bez wojska. Śmieci segreguje się do pięciu koszy w swojej bazie. Działa na wszystkich mapach oprócz Małpiego gaju.

Lasery i sieci mają te same zasady do wyboru (np. słodka flaga albo Diamentowy skarb), ale broń i zasady gra pamięta dla nich osobno.

## Granie i instalacja

Gra działa pod adresem https://dawidkubica.github.io/mini-troops/. Można grać od razu albo ją zainstalować:

- **Komputer (Chrome, Edge):** przycisk „Zainstaluj grę” w menu gry albo ikona instalacji w pasku adresu.
- **Android (Chrome):** przycisk „Zainstaluj grę” albo menu ⋮ → „Zainstaluj aplikację”.
- **iPhone, iPad (Safari):** Udostępnij → „Do ekranu początkowego”.

Po pierwszym uruchomieniu z internetem gra działa też bez sieci.

## Pad

Podłącz pada (USB albo Bluetooth) i naciśnij na nim dowolny przycisk. Przyciski, szybkość rozglądania i wibracje zmienia się w grze: Ustawienia → Pad i przyciski. Jeśli przycisk jest już zajęty, czynności zamieniają się miejscami.

## Listonosz

Własna karta na ekranie startowym. W podmenu wybiera się mapę, broń i to, czym zatrzymuje się kurierów: lasery albo sieci. Drużyny zanoszą paczki do swojej skrzynki albo do okienka pocztowego, które otwiera się na chwilę w różnych miejscach. `E` podnosi paczkę, `F` podaje ją koledze. Trafiony kurier gubi paczki i można je przejąć. Wygrywa 15 punktów albo więcej po trzech minutach.

## Porządek w pokoju

Własna karta na ekranie startowym. Podróżnicy zbierają śmieci i wrzucają je do pięciu koszy stojących w rzędzie w ich bazie: plastik i metal (żółty), szkło (zielony), papier (niebieski), bio (brązowy) i specjalne (fioletowy). Na początku leży 120 śmieci, a po 60 dobrych wrzutach wysypuje się kolejne 120. Naraz niesie się jeden rodzaj, najwyżej trzy sztuki. Śmieć wpada, gdy się postoi przed koszem pół sekundy. Dobry kosz daje punkt, zły wypluwa śmieć przed siebie. Punktów ujemnych nie ma. Przed meczem plansza pokazuje, co gdzie wrzucamy, a na końcu widać czystość segregacji w procentach i odznaki. Pełny opis: `docs/porzadek.md`.

## Łapanie motyli

Spokojny tryb z własnym podmenu (karta „Łapanie motyli” na ekranie startowym). Podróżnicy z siatkami łapią motyle po jednym i zanoszą je do szklanego słoika w swojej bazie. Gatunków jest 84 i wszystkie są prawdziwe: 32 lata na każdej mapie, pozostałe tylko na jednej. Złapane trafiają do albumu, który zapisuje się na urządzeniu.

## Losowe akcje

W trakcie meczu co jakiś czas dzieje się coś niespodziewanego: śnieżyca (gęsta mgła, rosnące zaspy spowalniają, wydeptane ścieżki nie), ulewa (woda zalewa najpierw najniższe miejsca, a potem powoli opada), rozlany sok, niska grawitacja albo wentylator, zrzut super broni, awaria zasilania, deszcz świec dymnych, magnetyczne sieci, cukier puder i godziny szczytu. Zawsze trwa najwyżej jedna akcja, a 4 sekundy wcześniej pojawia się duży napis z obrazkiem i dźwięk. Pierwsza przychodzi zaraz na początku meczu i jest to śnieżyca, ulewa, cukier puder albo awaria zasilania; te cztery trwają najdłużej. Częstość wybiera się w menu: Wyłączone, Rzadkie albo Częste.

## Dzień i noc

Pora dnia jest losowana na początku meczu i nie zmienia się do końca.

## Aktualizacje

Zainstalowana gra sama sprawdza, czy jest nowa wersja, i pokazuje w menu przycisk „Jest nowa wersja! Zaktualizuj”. Bez klikania nowa wersja włączy się po zamknięciu gry i ponownym otwarciu. Numer wersji widać na dole menu.

## Wydanie nowej wersji

Każde wysłanie zmian na gałąź `main` wydaje nową wersję i samo nadaje jej numer (zakładka Actions pokazuje postęp).

Jednorazowo trzeba włączyć stronę: Settings → Pages → Source: **GitHub Actions**.

Nowy plik w `js/` lub `ikony/` trzeba dopisać do listy `PLIKI` w `sw.js`, inaczej wydanie zatrzyma się z komunikatem.

## Kolejność rysowania

Cienie → odbicia w wodzie → scena → wektory ruchu → mgła ze smugami → cienie w zakamarkach → poświata → złożenie (rozmycie ruchu, mgła, poświata, ACES, smugi pędu) → napisy. Wszystkie kroki korzystają z jednego obrazu HDR i jednej głębi. Poziom jakości wybiera `Graf.setQualityPreset('low' | 'medium' | 'high' | 'ultra')`; lista tego, co włącza każdy poziom, jest na górze `js/grafika.js`.

## Pliki

- `js/procgeo.js`: kształty z przepisu (głazy, teren, sklejanie siatek, trzy poziomy szczegółów)
- `js/pbr.js`: faktury PBR liczone przy starcie; `Pbr.podmien()` pozwala wstawić gotowe pliki
- `js/niebo.js`: niebo z rozpraszaniem światła i wysokość słońca losowana na mecz
- `js/czastki.js`: iskry, kurz i krople liczone na karcie graficznej
- `js/akcje.js`: losowe akcje w trakcie meczu (czasy, częstość i siła na górze pliku)
- `js/sieci.js`: wyrzutnie, lot sieci i kokony złapanych żołnierzyków
- `js/dron.js`: nokaut i dron ratunkowy (czasy na górze pliku)
- `js/mozg.js`: zachowanie botów (liczby `MOZG` sprawdzone w meczach bot kontra bot) i `Slady`, czyli różne drogi, cele i miejsca powrotu
- `js/lina.js`: lina z hakiem i mana (zasięg, prędkości i czasy na górze pliku)
- `js/pogoda.js`: zaspy i ścieżki, powódź, mgła pogodowa i ich powolne znikanie (czasy i poziomy na górze pliku)
- `js/sprzet.js`: nieprzezroczysta zasłona dymna (ta sama zasada dla gracza i botów), tarcze i zasady uwalniania (czasy na górze pliku)
- `js/ratunek.js`: tryb „Do ostatniego”: noszenie kolegów, ładowarka i rozplątywarka w strefach ochronnych, czołganie na zasilaniu awaryjnym, wezwanie drona (czasy na górze pliku)
- `js/posterunek.js`: tryb „Gorący Posterunek”: przeskakująca strefa, jeden rywal w środku zatrzymuje punkty, dwa dymy na mecz, wybór miejsc na mapie, zapowiedź następnej (czasy na górze pliku)
- `js/diament.js`: tryb „Diamentowy skarb”: diamenty po nokautach, plecak, skarbiec i premie (liczby na górze pliku)
- `js/listonosz.js`: tryb „Listonosz”: paczki, skrzynki i okienko pocztowe, podania, boty (liczby na górze pliku, opis w `docs/listonosz.md`)
- `js/listonosz-mapy.js`: miejsca paczek i okienek na mapach
- `js/porzadek.js`: tryb „Porządek w pokoju”: frakcje i śmieci z modelami, kosze w bazach, wrzucanie i wyplucie, plansza „Co gdzie wrzucamy?”, odznaki, boty (liczby na górze pliku, opis w `docs/porzadek.md`)
- `js/tryby.js`: tryby gry (łapanie, słodka flaga), limity na górze pliku
- `js/ciasto.js`: tryb „Pieczenie ciasta”: rundy z jednym życiem, wkładanie i wyjmowanie ciasta, taktyka botów (liczba rund i czasy na górze pliku)
- `js/motyle.js`: baza 84 gatunków motyli (nazwy, rzadkość, mapa, opis) i malowanie ich skrzydeł
- `js/laka.js`: tryb „Łapanie motyli”: łapanie siatką, słoiki, przylot rzadkich i legendarnych motyli, zadania botów (czasy i szanse na górze pliku)
- `js/farba.js`: farba na mapie: pola, liczenie wyniku i obraz farby na powierzchniach
- `js/farbka-mapy.js`: wyjątki farbki dla poszczególnych map: co się nie liczy i szerokość śladu
- `js/farbka.js`: tryb „Bieg z kolorową farbką”: ślady, rozpryski, pędzel i spray, zbiornik, bazy, wynik i boty (liczby na górze pliku)
- `js/atlas.js`: album motyli, lista gatunków w podmenu i zdobycze po meczu
- `js/dane.js`: sieci i lasery (siła, szybkość, zasięg), składy, trudność, długość meczu
- `js/swiat.js`: wspólne narzędzia, lista map i mapa „Pokój dziecięcy”
- `js/swiatla.js`: lampy, które można rozbić, i ich światło
- `js/sklep.js`: mapa „Sklep ze słodyczami” (na górze pliku miejsca powrotu i rozmiar jeziora)
- `js/wulkan.js`: mapa „Wyspa wulkanu” (na górze pliku miejsca powrotu i wymiary wulkanu)
- `js/osiedle.js`: mapa „Osiedle domków” (na górze pliku miejsca powrotu i kształt rzeki)
- `js/jezioro.js`: mapa „Leśne jezioro” (na górze pliku miejsca powrotu, wielkość jeziora i melodie z dyskoteki)
- `js/basn.js`: mapa „Baśniowe miasto” (na górze pliku lista uliczek: położenie, wysokość i dach)
- `js/forteca.js`: mapa „Forteca w Piaskownicy” (na górze pliku wymiary, starty, piekarniki, miejsca zrzutów i kałuże)
- `js/dywan.js`: mapa „Miasteczko na dywanie” (na górze pliku wymiary, starty, piekarniki, miejsca zrzutów i kałuże)
- `js/wanna.js`: mapa „Bitwa w wannie” (na górze pliku wymiary, starty, piekarniki, miejsca zrzutów i kałuże)
- `js/ogrod.js`: mapa „Bitwa w ogródku” (na górze pliku granica, kałuża, starty, piekarniki, miejsca zrzutów i kałuże)
- `js/lozko.js`: mapa „Bitwa na łóżku” (na górze pliku wymiary łóżka, starty, piekarniki, miejsca zrzutów i kałuże)
- `js/malpigaj.js`: mapa „Małpi gaj” (na górze pliku miejsca powrotu; platformy i połączenia w ostatniej części)
- `js/zolnierz.js`: model żołnierzyka, broń, lasery i efekty
- `js/fizyka.js`: kolizje, promienie, ścieżki botów
- `js/gra.js`: sterowanie, boty, punktacja, kamera
- `js/dzwiek.js`: dźwięki
- `js/grafika.js`: poziomy jakości, faktury, woda, trawa, cienie w zakamarkach i poświata
- `js/muzyka.js`: wbudowane melodie
- `js/ustawienia.js`: okno ustawień jakości i głośności
- `js/pad.js`: obsługa pada, menu na padzie i ustawianie przycisków (przyciski na start na górze pliku)
- `muzyka/lista.js`: tu wpisuje się nazwy własnych plików MP3 wrzuconych do folderu `muzyka` (jeden albo kilka na mapę; po pierwszym odtworzeniu działają bez internetu)
- `js/instalacja.js`: przycisk instalacji i aktualizacji, numer wersji
- `sw.js`: trzyma grę na urządzeniu i podmienia ją na nową wersję
- `manifest.webmanifest`, `ikony/`: nazwa i ikona zainstalowanej aplikacji
- `.github/workflows/strona.yml`: automatyczne wydawanie na GitHub Pages

Biblioteka Three.js i czcionki pobierają się z sieci (jsDelivr, Google Fonts).

## Jak są ułożone mapy

- Każda mapa ma co najmniej trzy szlaki między bazami, a szlaki łączą się po drodze, więc z każdego miejsca są dwa wyjścia.
- Z bazy nie widać drugiej bazy. Długie proste przecinają osłony stojące na przemian z lewej i z prawej.
- Boty nie chodzą zawsze najkrótszą drogą. Każdy losuje ulubione części mapy i omija miejsca, w których jego drużyna niedawno oberwała.
- Miejsc powrotu jest dużo: stała lista z pliku mapy i kilkadziesiąt osłoniętych miejsc znajdowanych automatycznie.
- `docs/bieg-z-kolorowa-farbka.md`: specyfikacja trybu „Bieg z kolorową farbką” (wszystkie etapy są w grze)
