# Porządek w pokoju

Spokojny tryb bez broni, z własną kartą na ekranie startowym. Żołnierzyki są przebrane za podróżników. Drużyny po pięć osób zbierają śmieci rozrzucone po mapie i segregują je do koszy w swojej bazie. Liczby do strojenia są na górze pliku `js/porzadek.js` (`PORZADEK`).

## Frakcje i kosze

| Frakcja | Kosz | Śmieci na mapie |
|---|---|---|
| Plastik i metal | żółty | zgnieciona butelka, kubeczek po jogurcie, zakrętka, słomka, karton po soku, foliowa torebka, pognieciona puszka, wieczko, kapsel, spinacz |
| Szkło | zielony | słoik po dżemie, szklana butelka, buteleczka po syropie |
| Papier | niebieski | zmięty papier, kartonik po przekąskach, paragon, chusteczka, stara gazeta, rolka po papierze, zużyty zeszyt |
| Bio | brązowy | ogryzek, skórka od banana, skorupki jajka, fusy z kawy, skórka pomarańczy, obierki z ziemniaków, zwiędłe liście |
| Specjalne | fioletowy | zużyta bateria, stary kabel, pęknięta żarówka, stary telefon, zepsuty pilot, puszka po farbie |

Metal wrzuca się do żółtego kosza razem z plastikiem, tak jak w Polsce. Paragony i zużyte chusteczki w prawdziwych śmietnikach idą do zmieszanych, ale w grze trafiają do papieru.

W każdej bazie stoi pięć koszy w tej samej kolejności, zawsze w jednym prostym rzędzie przed bazą, przodem do środka mapy. Cały rząd stoi na płaskim, najwyżej 60 cm wyżej albo niżej niż baza, i ma przed sobą wolne miejsce. Gra szuka najpierw rzędu z odstępem 4,2 m, a gdy się nie mieści, z odstępem 3,6, 3 albo 2,6 m, dalej od bazy albo obróconego. Gdzie się da, obie bazy mają ten sam układ. Każdy kosz ma naklejkę z obrazkiem i nazwą frakcji, pasek w barwie drużyny i oczy.

## Przebieg

- Na początku na mapie leży 120 śmieci, po 24 z każdej frakcji: 45 bliżej jednej bazy, 45 bliżej drugiej i 30 na środku. Śmieci po obu stronach leżą parami tyle samo drogi od swojej bazy i mają tę samą frakcję.
- Gdy obie drużyny razem wrzucą dobrze 60 śmieci, z nieba wysypuje się kolejne 120 (znowu po 24 z frakcji), w luki między pierwszymi. Więcej fal nie ma: razem jest 240 śmieci.
- `E` albo lewy przycisk myszy (na padzie przycisk „uwolnij” albo strzał) podnosi śmieć, `R` odkłada. Naraz niesie się jeden rodzaj, najwyżej trzy sztuki.
- Wrzut to postój: trzeba stanąć przed koszem w swojej bazie (od strony naklejki) i stać 0,5 sekundy (`kosz.postoj`). Wtedy wpada pierwszy śmieć, a kolejne co 0,35 s, dopóki stoisz. Przejście obok kosza, nawet tuż przed nim, niczego nie wrzuca. Kto podniósł wypluty śmieć tuż przed koszem, musi najpierw odejść krok od kosza.
- Dobry kosz: punkt dla drużyny, pokrywa kłapie. Zły kosz: punktu nie ma, kosz podskakuje, kręci „nie” i wypluwa śmieć 2,4–3,3 m przed siebie. Każdy może go znowu podnieść. Punktów ujemnych nie ma.
- Kosze rywali nie przyjmują śmieci.
- Mecz kończy się, gdy wszystkie 240 śmieci są w koszach, albo po sześciu minutach. Wygrywa drużyna z większą liczbą punktów.

## HUD

- Niesione śmieci: obrazek każdej sztuki (ten sam model co w grze), nazwy rodzajów z liczbą sztuk, np. „Zgnieciona butelka, pognieciona puszka × 2” i strzałka z odległością do koszy. HUD nie podpowiada koloru kosza: tego uczy plansza przed meczem.
- Nad najbliższymi śmieciami są znaczniki z nazwą, a z pełnymi rękami znacznik „Kosze” nad bazą.
- Przed koszem napis podpowiada „Zatrzymaj się, żeby wrzucić”, a w trakcie postoju „Stój, śmieć zaraz wpadnie…”.
- Górny pasek mówi, ile śmieci zostało i po ilu dobrych wrzutach wysypią się nowe.

## Plansza „Co gdzie wrzucamy?”

Przed każdym meczem (także po „Jeszcze raz”) pokazuje się plansza z pięcioma koszami: obrazek kosza, nazwa frakcji, kolor, obrazki wszystkich śmieci z podpisami i krótki opis. Młodsze dzieci patrzą na obrazki, starsze czytają. Kliknięcie, dowolny klawisz albo przycisk pada zaczyna mecz od razu, a po 20 sekundach mecz zaczyna się sam. `Esc` zamyka planszę bez startu. W podmenu przycisk „Co gdzie wrzucamy?” pokazuje tę samą planszę bez startu.

## Koniec meczu

- Czystość segregacji: dobre wrzuty podzielone przez wszystkie wrzuty, w procentach, dla każdej drużyny i w tabeli dla każdego gracza.
- Odznaki, tylko za dobre rzeczy:
  - **Mistrz plastiku:** najwięcej dobrze wrzuconego plastiku i metalu (żółty kosz).
  - **Szybki wślizg:** najszybszy dobry wrzut od podniesienia śmiecia.
  - **Kurier PSZOK:** najwięcej dobrze wrzuconych odpadów specjalnych.
  - **Kto pomylił słoik z puszką?:** tylko przy ustawieniu „Kosze mówią: Z żartem” i tylko gdy jakiś kosz coś wypluł. Nie wskazuje nikogo, podaje liczbę wyplutych śmieci.

## Kosze mówią

W podmenu można wybrać, jak kosze komentują wrzuty: „Spokojnie” (domyślnie, krótko i rzeczowo, po pomyłce mówią, do którego kosza to idzie) albo „Z żartem” („Bleee! Kosz na papier wypluł zgniecioną butelkę!”).

## Boty

- Idą do najbliższego śmiecia, do którego nie idzie już kolega. Z jednym śmieciem dobierają drugi tej samej frakcji, jeśli leży bliżej niż 10 m.
- Czasem wybierają zły kosz: łatwi w 16% wrzutów, normalni w 8%, trudni w 3%. Koledzy gracza zawsze jak normalni.
- Nie zabierają śmiecia spod nóg graczowi z własnej drużyny.
- Wrzucają tylko do kosza, do którego idą. Podchodzą do niego od przodu przez punkt podejścia (najdalszy wolny punkt do 3 m przed koszem, na tej samej wysokości) i stają przed nim, żeby postój się zaliczył.
- Mecz samych botów ze wszystkimi 240 śmieciami trwa zwykle dwie do trzech i pół minuty.
