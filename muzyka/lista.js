// Własna muzyka. Wrzuć pliki MP3 do tego folderu i wpisz ich nazwy między apostrofy.
// Można podać jeden plik albo kilka w nawiasie [ ]: grają wtedy po kolei, w kółko.
// Puste miejsce ('') oznacza, że gra używa swojej wbudowanej melodii.
const PLUCKY = ['Plucky Adventure.mp3', 'Plucky Adventure (1).mp3'];
const BOUNCY = ['Bouncy Block Adventure.mp3', 'Bouncy Block Adventure (1).mp3'];
const MUZYKA_PLIKI = {
  menu:    PLUCKY,
  motyle:  '',       // Łapanie motyli (spokojna wbudowana pozytywka)
  pokoj:   BOUNCY,   // Pokój dziecięcy
  sklep:   BOUNCY,   // Sklep ze słodyczami
  wulkan:  BOUNCY,   // Wyspa wulkanu
  osiedle: BOUNCY,   // Osiedle domków
  malpi:   BOUNCY,   // Małpi gaj
  jezioro: BOUNCY,   // Leśne jezioro
  basn:    BOUNCY,   // Baśniowe miasto
  forteca: BOUNCY,   // Forteca w Piaskownicy
  dywan:   BOUNCY,   // Miasteczko na dywanie
  wanna:   BOUNCY,   // Bitwa w wannie
  ogrod:   BOUNCY,   // Bitwa w ogródku
  lozko:   BOUNCY,   // Bitwa na łóżku
};
