# Audyt UX/UI: Guitar Neck UI

**Data:** 2026-10-05  
**Metoda:** ręczny audyt wizualny w Playwright MCP. Każdy wymieniony zrzut powstał po `browser_snapshot` i `browser_take_screenshot`; wnioski wizualne oparto na obejrzanych screenshotach, nie wyłącznie na DOM. Wymiary: 1440×900, 1366×768 oraz 390×844.  
**Zakres:** ekran główny, tryb skali, tryb akordu, relacja skala-akord, AI Chat, lekcja, aktywne ćwiczenie i wynik, formularze logowania i rejestracji. Kod aplikacji nie był zmieniany.

## Podsumowanie

Gryf jest rzeczywiście centralnym narzędziem po wejściu do `/app`: na dużym ekranie zajmuje szerokość widoku i ma dobry kontrast z tłem. Największą przeszkodą jest mobile: panel sterowania, zakres progów, gryf, legenda i szczegóły porównania wymagają poziomego przewijania; część treści jest ucięta. W lekcji i wyniku ćwiczenia treści AI pokazują surowe znaczniki Markdown, a wynik jest tekstowo oddzielony od stanu gryfu. Strona główna nie pokazuje gryfu ani jednoznacznego CTA do natychmiastowego wypróbowania narzędzia. Formularze kont są używalne, ale mają odmienny język wizualny.

**Czy nowy użytkownik od razu rozumie?**

- **Gdzie jest narzędzie:** tak po wejściu do `/app`; nie na stronie głównej, gdzie dominuje hero i karty funkcji.
- **Co ogląda:** desktopowe wzorce identyfikują wybór w pasku ustawień i kartę szczegółów; nagłówek widoku lub tytuł w rodzaju „C-dur na gryfie” byłby czytelniejszy niż same selektory.
- **Jak zmienić widok:** selektory Show/Compare, typ i zakres są dostępne, ale angielski tekst „I want to” oraz długie poziome paski są mniej intuicyjne i gorzej działają na telefonie.
- **Co oznaczają kolory/markery:** aktywne tryby pokazują legendę. Neutralne kropki w stanie początkowym są słabo widoczne, a kolory stopni łatwo pomylić bez legendy w zasięgu wzroku.
- **Następny krok:** przyciski Show, Wyślij i Sprawdź są widoczne. W lekcji prompt i akcja ćwiczenia współistnieją w różnych miejscach, a odpowiedź AI nie prowadzi wzroku przez wyraźny, uporządkowany krok.

## Zrzuty i snapshoty

Snapshoty `.snapshot.yml` leżą obok screenshotów i mają ten sam prefiks. Widoki logowania/rejestracji pozostawiono w stanie pustych formularzy; nie wysyłano danych konta. Widok lekcji oraz ćwiczenia aktywnego powstał w sesji z działającym API; żądanie lekcji zwróciło HTTP 200. Dla tych stanów nie odtwarzano ponownie generowania AI tylko po to, by wykonać kolejne screenshoty.

| Widok                      | 1440×900                                                    | 1366×768                                                    | 390×844                                                    |
| -------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------- |
| Ekran główny               | [PNG](../screenshots-ux-audit/home-1440x900.png)            | [PNG](../screenshots-ux-audit/home-1366x768.png)            | [PNG](../screenshots-ux-audit/home-390x844.png)            |
| Scale Mode, aktywny        | [PNG](../screenshots-ux-audit/scale-active-1440x900.png)    | [PNG](../screenshots-ux-audit/scale-active-1366x768.png)    | [PNG](../screenshots-ux-audit/scale-active-390x844.png)    |
| Chord Mode                 | [PNG](../screenshots-ux-audit/chord-mode-1440x900.png)      | [PNG](../screenshots-ux-audit/chord-mode-1366x768.png)      | [PNG](../screenshots-ux-audit/chord-mode-390x844.png)      |
| Scale + Chord Relationship | [PNG](../screenshots-ux-audit/relationship-1440x900.png)    | [PNG](../screenshots-ux-audit/relationship-1366x768.png)    | [PNG](../screenshots-ux-audit/relationship-390x844.png)    |
| AI Chat, pusty stan        | [PNG](../screenshots-ux-audit/ai-chat-1440x900.png)         | [PNG](../screenshots-ux-audit/ai-chat-1366x768.png)         | [PNG](../screenshots-ux-audit/ai-chat-390x844.png)         |
| Lekcja z odpowiedzią AI    | nie powtórzono                                              | nie powtórzono                                              | [PNG](../screenshots-ux-audit/lesson-390x844.png)          |
| Aktywne ćwiczenie          | [PNG](../screenshots-ux-audit/exercise-active-1440x900.png) | nie powtórzono                                              | [PNG](../screenshots-ux-audit/exercise-active-390x844.png) |
| Wynik ćwiczenia            | [PNG](../screenshots-ux-audit/exercise-result-1440x900.png) | [PNG](../screenshots-ux-audit/exercise-result-1366x768.png) | [PNG](../screenshots-ux-audit/exercise-result-390x844.png) |
| Logowanie                  | [PNG](../screenshots-ux-audit/login-1440x900.png)           | [PNG](../screenshots-ux-audit/login-1366x768.png)           | [PNG](../screenshots-ux-audit/login-390x844.png)           |
| Rejestracja                | [PNG](../screenshots-ux-audit/register-1440x900.png)        | [PNG](../screenshots-ux-audit/register-1366x768.png)        | [PNG](../screenshots-ux-audit/register-390x844.png)        |

Stan początkowy, przed aktywacją wzorca, ma dodatkowe screenshoty: [Scale Mode 1440×900](../screenshots-ux-audit/scale-mode-1440x900.png), [Scale Mode 390×844](../screenshots-ux-audit/scale-mode-390x844.png). Aktywny Scale Mode obejmuje wszystkie trzy breakpointy powyżej.

## Problemy UX/UI

### 1. Poziomy overflow w podstawowym przepływie na mobile

**Priorytet: High.** Na 390 px pasek wyboru skali/akordu nie mieści się w widoku, gryf pokazuje tylko część progów, a użytkownik musi jednocześnie przewijać stronę pionowo i elementy poziomo. Przy relacji dochodzą ucięta legenda i obok siebie dwie kolumny szczegółów, z których druga wypada poza ekran. Potwierdzają to m.in. [Scale Mode](../screenshots-ux-audit/scale-active-390x844.png), [Chord Mode](../screenshots-ux-audit/chord-mode-390x844.png) i [Relationship](../screenshots-ux-audit/relationship-390x844.png).

**Dlaczego przeszkadza:** nauka wymaga widzieć nuty i ich relacje przestrzenne; niewidoczny fragment gryfu utrudnia ćwiczenie, a zagnieżdżony poziomy scroll jest trudny do odkrycia i przypadkowo przesuwa cały dokument.

**Propozycja:** na wąskim ekranie składać wybór w krótkie, zawijane sekcje lub kompaktowy pasek; pokazywać jawny zakres widocznych progów i proste sterowanie przesuwaniem gryfu. Szczegóły porównania układać w pionie, legendę zawijać albo udostępniać jako czytelny panel dostępny przy gryfie. Nie zmniejszać gryfu do nieczytelnych markerów.

### 2. Odpowiedzi AI wyświetlają surowy Markdown

**Priorytet: High.** Lekcja i wynik zawierają dosłowne `**` oraz backticki w tekście. Widać to na [lekcji mobile](../screenshots-ux-audit/lesson-390x844.png) i [wyniku desktop](../screenshots-ux-audit/exercise-result-1440x900.png).

**Dlaczego przeszkadza:** treść wygląda jak uszkodzona, utrudnia skanowanie instrukcji i obniża zaufanie do nauczyciela. Szczególnie dotyka początkujących, dla których sama treść zawiera nowe terminy i skróty.

**Propozycja:** renderować obsługiwany Markdown semantycznie (akapity, listy, pogrubienie, kod inline) i ograniczyć styl list do czytelnych, odseparowanych punktów; zapewnić bezpieczne renderowanie treści AI.

### 3. Wynik ćwiczenia jest tekstem w czacie, nie stanem narzędzia

**Priorytet: High.** Po kliknięciu „Sprawdź” odpowiedź podaje trafienia i brakujące pozycje, ale gryf wraca do widoku bez wyraźnego oznaczenia poprawnych i pominiętych nut; wynik znajduje się w przewijanym panelu czatu. Screenshot [wyniku 1440×900](../screenshots-ux-audit/exercise-result-1440x900.png) pokazuje rozdzielenie gryfu od długiej odpowiedzi.

**Dlaczego przeszkadza:** użytkownik musi pamiętać wynik słowny i sam mapować go z powrotem na gryf. W edukacyjnym zadaniu o lokalizacji dźwięków to właśnie gryf powinien pokazywać korektę.

**Propozycja:** utrzymać stan odpowiedzi na gryfie po sprawdzeniu: odróżnić poprawne wybory, pominięcia i błędne kliknięcia; obok pokazać zwięzłe podsumowanie (np. „7 znalezionych, 5 pominiętych”) oraz następny krok. Dłuższe wyjaśnienie zostawić nauczycielowi.

### 4. Strona główna nie prowadzi bezpośrednio do gryfu

**Priorytet: Medium.** Pierwszy ekran na wszystkich rozmiarach eksponuje hero, opis produktu i logowanie/rejestrację; gryf jest poza widokiem. [Ekran główny 1440×900](../screenshots-ux-audit/home-1440x900.png) pokazuje cztery karty funkcji, ale żadna nie jest jednoznacznym przyciskiem „Otwórz gryf / Wypróbuj”.

**Dlaczego przeszkadza:** nowy użytkownik nie widzi od razu kluczowego narzędzia i może odczytać konto jako warunek rozpoczęcia nauki.

**Propozycja:** dodać wyraźny, bezrejestracyjny punkt wejścia do gryfu i mały, rzeczywisty podgląd gryfu już na stronie głównej. Zachować lekcje i pozostałe wejścia, nie budować nowej strony marketingowej.

### 5. Znaczenie markerów zależy od legendy, a stan początkowy jest mało czytelny

**Priorytet: Medium.** Puste markery w początkowym `/app` są ciemnoszare na ciemnym gryfie i słabo widoczne. Po aktywacji kolorowe kropki w scale mode mają litery nut, podczas gdy legenda opisuje stopnie interwałowe; legenda jest długa i na mobile ucieka poza ekran. W porównaniu kolory oraz obwódki są informatywne, lecz kilka stanów ma podobny niebieski kolor.

**Dlaczego przeszkadza:** kolor bez stale dostępnego klucza nie wyjaśnia funkcji, a sama barwa nie jest niezawodnym rozróżnieniem dla osób z zaburzeniami widzenia barw.

**Propozycja:** utrzymać legendę blisko gryfu i w obrębie viewportu; dodać redundantne cechy (kształt, obwódka, tekst/tooltip), podnieść kontrast neutralnych kropek oraz pokazać wybrany wzór/root w nagłówku widoku. W trybie ćwiczeń zachować osobne, konsekwentne znaczniki dla celu i roota.

### 6. Kontrolki są opisane po angielsku, reszta doświadczenia po polsku

**Priorytet: Medium.** Na `/app` dominują „I want to”, „Show”, „Range”, „Custom”, „Intervals Legend” oraz „Markers”, podczas gdy ćwiczenie i szczegóły są po polsku. Na stronie głównej opisy są angielskie, zaś karty lekcji są polskie.

**Dlaczego przeszkadza:** początkujący musi przełączać język w ramach jednego zadania; angielskie „I want to” nie objaśnia różnicy między pokazaniem wzoru a porównaniem.

**Propozycja:** ujednolicić język interfejsu na polski i nazwać komendy operacyjnie, np. „Pokaż na gryfie” / „Porównaj skalę i akord”; termin angielski zachować pomocniczo tam, gdzie należy do słownika gitarowego.

### 7. Chat na desktopie marnuje połowę dostępnej powierzchni

**Priorytet: Medium.** W stanie AI Chat panel jest podzielony na pustą lewą kolumnę i czat po prawej, a obszar rozmowy zaczyna się od pustej historii. Zrzut [AI Chat 1440×900](../screenshots-ux-audit/ai-chat-1440x900.png) dobrze pokazuje niewykorzystane miejsce.

**Dlaczego przeszkadza:** nie wiadomo, czy lewa część ma zawierać gryf, czy aplikacja nie załadowała treści; czat jest wąski mimo dużego ekranu.

**Propozycja:** jeśli lewa kolumna ma być gryfem, umieścić tam rzeczywisty kontekst i krótki opis aktualnego stanu. Jeśli nie, wykorzystać szerokość na rozmowę i przykłady promptów, zamiast utrzymywać pusty panel.

### 8. Formularze kont wyglądają jak osobna aplikacja

**Priorytet: Medium.** Logowanie i rejestracja mają ciemnogranatowe karty, niebieskie przyciski i linki na prawie białym tle, podczas gdy narzędzie jest jasne z zielonym akcentem. [Logowanie](../screenshots-ux-audit/login-1440x900.png) i [rejestracja](../screenshots-ux-audit/register-1440x900.png).

**Dlaczego przeszkadza:** zmiana motywu między wejściem na stronę i kontem osłabia spójność produktu. Na stronie głównej dodatkowo etykieta „Sign In” ma słabszy kontrast niż główne CTA.

**Propozycja:** zachować prosty, skoncentrowany układ formularzy, lecz przenieść typografię, kolory akcentu, stany fokusu i przyciski do tych samych tokenów co reszta aplikacji; sprawdzić kontrast linków i CTA.

### 9. Panel lekcji miesza instrukcję, chat i sterowanie ćwiczeniem

**Priorytet: Medium.** Odpowiedź nauczyciela, prośba użytkownika i aktywne zadanie występują jako kolejne długie dymki; prompt pozostaje na dole, a akcja „Sprawdź” przenosi się nad gryf. Na [lekcji mobile](../screenshots-ux-audit/lesson-390x844.png) odpowiedź jest dodatkowo ucięta przez poziomy overflow.

**Dlaczego przeszkadza:** uczący się nie zawsze wie, czy ma czytać, klikać nuty, czy już odpowiadać w czacie; instrukcja ćwiczenia ginie w historii wiadomości.

**Propozycja:** wizualnie wydzielić bieżące zadanie (krótkie polecenie i status), zostawiając historię wyjaśnień w czacie. Dodać jasny postęp lekcji oraz jeden kontekstowy następny krok.

### 10. Typografia i hierarchia są niespójne między obszarami

**Priorytet: Low.** Strona główna łączy duże szeryfowe nagłówki z sans-serifowymi kartami; główne narzędzie ma drobne etykiety nad gryfem, a auth używa innej skali fontu i odcieni. Część ważnych informacji (stopnie i legenda) ma podobny ciężar do drugorzędnych elementów.

**Dlaczego przeszkadza:** odbiorca musi za każdym razem odczytywać hierarchię od nowa; ważna legenda nie konkuruje skutecznie z gęstością gryfu i kontrolek.

**Propozycja:** ustalić niewielką skalę typograficzną dla tytułu trybu, etykiet kontrolnych, danych muzycznych i pomocy. Nie zmieniać gryfu w dekoracyjny hero; priorytetem pozostaje czytelny odczyt markerów.

## Szybkie poprawki

- Naprawić renderowanie Markdown wiadomości AI; pokryć bold, listy, kod inline i łamanie długich linii testami.
- Dodać do strony głównej widoczny punkt wejścia do gryfu bez wymogu rejestracji.
- Ujednolicić teksty kontrolek na polski i wyjaśnić Show/Compare językiem zadania.
- Na telefonie zawijać panel sterowania i szczegóły porównania; nie ustawiać dwóch pełnych kart szczegółów w jednym wierszu.
- Poprawić kontrast stanu neutralnego oraz zachować widoczną legendę/oznaczenia podczas przewijania gryfu.
- Po sprawdzeniu ćwiczenia zostawiać markery odpowiedzi i pokazywać krótkie, strukturalne podsumowanie.
- Dopasować auth do palety i typografii aplikacji oraz podnieść kontrast „Sign In” na stronie głównej.

## Większe zmiany projektowe

- Zaprojektować mobilny tryb pracy z gryfem: jawny zakres progów, łatwe przesuwanie między pozycjami oraz kompaktowy panel sterowania, przy zachowaniu rozmiaru markerów i nazewnictwa strun.
- Wprowadzić spójny model stanu nauki: kontekstowy nagłówek wzoru, stale dostępny klucz kolorów i wizualny feedback ćwiczenia na gryfie.
- Uporządkować lekcję jako sekwencję: cel → krótkie wyjaśnienie → interakcja na gryfie → informacja zwrotna → następny krok. Chat wspiera nauczyciela, ale nie zastępuje panelu ćwiczenia.
- Zdefiniować wspólne tokeny kolorów, typografii, spacingu, focus/hover/disabled dla strony głównej, narzędzia i auth; nie zmieniać palety markerów bez testu czytelności na ciemnym podstrunniku.

## Kierunek wizualny

Zachować obecny jasny, spokojny interfejs roboczy i ciemny, kontrastowy gryf jako główną scenę. Zielony akcent może oznaczać działanie i stan wybrany, natomiast kolory muzyczne niech pozostaną zarezerwowane dla nut/interwałów i będą zawsze opisane tekstem lub kształtem. Zmniejszyć dekoracyjność strony wejściowej, przenieść realny gryf wyżej i nadać wszystkim widokom jedną typografię oraz zestaw kontrolek. Projektować najpierw czytelny przepływ: wybór → gryf → objaśnienie/ćwiczenie → wynik.

## 10 zmian o największym wpływie

1. Usunąć poziomy overflow panelu i kart porównania na mobile; zaprojektować czytelne przesuwanie progów.
2. Renderować wiadomości AI jako właściwy Markdown.
3. Pokazywać odpowiedź ćwiczenia bezpośrednio na gryfie i utrzymywać stan po submit.
4. Dodać jednoznaczne wejście do gryfu ze strony głównej bez rejestracji.
5. Zapewnić legendę markerów w zasięgu wzroku i redundantne kodowanie nieoparte wyłącznie na kolorze.
6. Ujednolicić język interfejsu, szczególnie toolbar i legendę.
7. Wydzielić bieżące zadanie lekcji od historii rozmowy.
8. Wykorzystać pustą kolumnę AI Chat na kontekst gryfu albo poszerzyć rozmowę.
9. Ujednolicić wygląd logowania/rejestracji z tokenami reszty produktu.
10. Uporządkować typografię i hierarchię, pozostawiając gryf jako dominujący obszar pracy.

## Ograniczenia audytu

- Dynamiczny wynik i widok lekcji zostały sprawdzone na faktycznej odpowiedzi API; dodatkowe zrzuty tych samych stanów nie były odtwarzane po ich opuszczeniu, aby nie uruchamiać ponownie generowania AI. Dlatego brakuje ich wariantów 1440×900 i 1366×768 dla lekcji oraz 1366×768 dla aktywnego ćwiczenia.
- Formularze logowania i rejestracji oceniono tylko wizualnie w stanie pustym. Nie wysłano żadnych danych logowania, nie oceniano błędu serwera ani zalogowanego stanu.
- To audyt ekspercki screenshotów i snapshotów, nie pełny test WCAG: nie wykonano pomiaru kontrastu narzędziem, testu klawiatury/czytnika ekranu ani badań z użytkownikami.
- W konsoli pojawiło się ostrzeżenie Angular `NG0956` podczas interakcji z lekcją. Nie wpływało ono na widoczny przebieg audytu i nie analizowano go jako problemu UX.
