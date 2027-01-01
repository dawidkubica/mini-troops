# Porządek w pokoju

Spokojny tryb bez broni, z własną kartą na ekranie startowym. Żołnierzyki są przebrane za podróżników. Drużyny po pięć osób zbierają śmieci rozrzucone po mapie i segregują je do koszy w swojej bazie. Liczby do strojenia są na górze pliku `js/porzadek.js` (`PORZADEK`).

## Frakcje i kosze

| Frakcja | Kosz | Śmieci na mapie |
|---|---|---|
| Plastik | żółty | zgnieciona butelka, kubeczek po jogurcie, zakrętka, słomka |
| Metal | czerwony z szarą pokrywą | pognieciona puszka, wieczko, kapsel, spinacz |
| Papier | niebieski | zmięty papier, kartonik po przekąskach, paragon, chusteczka |
| Bio | brązowy | ogryzek, skórka od banana, skorupki jajka, fusy z kawy |
| Specjalne | fioletowy | zużyta bateria, stary kabel, pęknięta żarówka |

W każdej bazie stoi pięć koszy w tej samej kolejności, w rzędzie przed bazą (gdy się nie mieści, na łuku), przodem do środka mapy, co najmniej 4,2 metra od siebie. Gdzie się da, obie bazy mają ten sam układ. Dzięki temu nie da się przypadkiem podejść do złego kosza. Każdy kosz ma naklejkę z obrazkiem i nazwą frakcji, pasek w barwie drużyny i oczy.

## Przebieg

- Na mapie leży 40 śmieci, po 8 z każdej frakcji: 15 bliżej jednej bazy, 15 bliżej drugiej i 10 na środku. Śmieci po obu stronach leżą parami tyle samo drogi od swojej bazy i mają tę samą frakcję. Nowe się nie pojawiają.
- `E` albo lewy przycisk myszy (na padzie przycisk „uwolnij” albo strzał) podnosi śmieć, `R` odkłada. Naraz niesie się jeden rodzaj, najwyżej trzy sztuki.
- Z niesionym śmieciem wystarczy podejść do kosza w swojej bazie od przodu (od strony naklejki) i stanąć do niego przodem: śmieci wpadają same, po jednym. Kto idzie bokiem wzdłuż rzędu koszy, niczego nie wrzuci. Kto podniósł wypluty śmieć tuż przed koszem, musi najpierw odejść krok od kosza.
- Dobry kosz: punkt dla drużyny, pokrywa kłapie. Zły kosz: punktu nie ma, kosz podskakuje, kręci „nie” i wypluwa śmieć 2,4–3,3 m przed siebie. Każdy może go znowu podnieść. Punktów ujemnych nie ma.
- Kosze rywali nie przyjmują śmieci.
- Mecz kończy się, gdy wszystkie śmieci są w koszach, albo po czterech minutach. Wygrywa drużyna z większą liczbą punktów.

## HUD

- Niesiony śmieć: obrazek tego samego modelu co w grze, nazwa, liczba sztuk i strzałka z odległością do koszy. HUD nie podpowiada koloru kosza: tego uczy plansza przed meczem.
- Nad najbliższymi śmieciami są znaczniki z nazwą, a z pełnymi rękami znacznik „Kosze” nad bazą.

## Plansza „Co gdzie wrzucamy?”

Przed każdym meczem (także po „Jeszcze raz”) pokazuje się plansza z pięcioma koszami: obrazek kosza, nazwa frakcji, kolor, obrazki wszystkich śmieci z podpisami i krótki opis. Młodsze dzieci patrzą na obrazki, starsze czytają. Kliknięcie, dowolny klawisz albo przycisk pada zaczyna mecz od razu, a po 20 sekundach mecz zaczyna się sam. `Esc` zamyka planszę bez startu. W podmenu przycisk „Co gdzie wrzucamy?” pokazuje tę samą planszę bez startu.

## Koniec meczu

- Czystość segregacji: dobre wrzuty podzielone przez wszystkie wrzuty, w procentach, dla każdej drużyny i w tabeli dla każdego gracza.
- Odznaki, tylko za dobre rzeczy:
  - **Mistrz plastiku:** najwięcej dobrze wrzuconego plastiku.
  - **Szybki wślizg:** najszybszy dobry wrzut od podniesienia śmiecia.
  - **Kurier PSZOK:** najwięcej dobrze wrzuconych odpadów specjalnych.
  - **Kto pomylił słoik z puszką?:** tylko przy ustawieniu „Kosze mówią: Z żartem” i tylko gdy jakiś kosz coś wypluł. Nie wskazuje nikogo, podaje liczbę wyplutych śmieci.

## Kosze mówią

W podmenu można wybrać, jak kosze komentują wrzuty: „Spokojnie” (domyślnie, krótko i rzeczowo, po pomyłce mówią, do którego kosza to idzie) albo „Z żartem” („Bleee! Kosz na papier wypluł zgniecioną butelkę!”).

## Boty

- Idą do najbliższego śmiecia, do którego nie idzie już kolega. Z jednym śmieciem dobierają drugi tej samej frakcji, jeśli leży bliżej niż 10 m.
- Czasem wybierają zły kosz: łatwi w 16% wrzutów, normalni w 8%, trudni w 3%. Koledzy gracza zawsze jak normalni.
- Nie zabierają śmiecia spod nóg graczowi z własnej drużyny.
- Wrzucają tylko do kosza, do którego idą, i podchodzą do niego od przodu.
- Mecz samych botów trwa zwykle około minuty (w testach 0:33–0:57 na wszystkich 11 mapach).
