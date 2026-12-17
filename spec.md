# Wackelturm – Spec (Entwurf, 17.12.2026)

## Ziel
Jedes Kind baut auf dem eigenen iPad einen wackeligen Turm. Die Höhe aller Türme ist live auf der Tafel zu sehen, mit Rangliste.

## Für wen
Klasse (ca. 25–30 Kinder, Förderschule KME), Lehrkraft an der ViewSonic-Tafel.

## Muss können
- Tafel (`board.html`): erzeugt Raumcode, zeigt QR-Code und Code, zeigt pro Gerät Spitzname, Höhe und Turm-Balken, Rangliste.
- Lehrkraft startet und beendet die Runde mit Timer an der Tafel. Danach Rangliste.
- iPad (`play.html`): Beitritt per QR-Code oder Code, Spitzname eingeben, Blöcke stapeln (Matter.js, lokal), Turm wackelt.
- **Höhe** = höchster Punkt des Turms, der noch steht.
- **Einsturz:** Turm wird geleert, das Kind fängt neu an. Die beste erreichte Höhe der Runde bleibt gespeichert und zählt für die Rangliste.
- Verbindung per PeerJS/WebRTC wie in `mathe-runde/js/net.js` (`hostRoom` / `joinRoom`). Bibliotheken lokal in `lib/`, kein CDN.
- Läuft offline-fähig als Webseite (GitHub Pages oder Datei), Design Olympia 1972 (`design.css`).
- Wiederverbinden nach Verbindungsabbruch, Daten ca. 5x pro Sekunde.

## Darf nie passieren
- Daten verlassen das Gerät, außer dem Verbindungsaufbau (PeerJS-Vermittlung).
- Spitzname wird als HTML oder Code ausgeführt (Eingaben bleiben Text, höchstens 12 Zeichen).
- Ein Gerät gibt sich als anderes aus oder schickt eine unmögliche Höhe (negativ, keine Zahl, größer als erlaubt) oder zu viele Nachrichten.
- Ein Spiel außerhalb der Runde verändert die Rangliste.
- Spitznamen oder Rangliste werden gespeichert oder getrackt.
- Geheimnisse im Code (hier keine nötig).

## Fertig, wenn (prüfbare Sätze)
- Eine Nachricht mit Höhe < 0, Höhe > Höchstwert, fehlender Zahl oder falschem Typ wird abgelehnt.
- Ein Name mit `<script>` erscheint auf der Tafel als reiner Text. Ein Name über 12 Zeichen wird gekürzt, ein leerer Name wird abgelehnt.
- Die Rangliste ist nach bester Höhe sortiert. Bei Gleichstand steht der früher erreichte Wert vorn.
- Nach Einsturz zeigt das iPad Höhe 0, die Tafel behält die beste Höhe.
- Zwei Geräte mit demselben Namen bleiben getrennte Einträge.
- Nachrichten außerhalb der Runde (vor Start, nach Ende) ändern die Rangliste nicht.
- 30 Testgeräte gleichzeitig: Rangliste bleibt richtig.
- Am echten iPad und an der echten Tafel im Schul-WLAN getestet (das prüfst du selbst).

## Offene Punkte
- Maximale Höhe, Rundenlänge (Vorschlag 3 Minuten, einstellbar).
- Schul-WLAN: Geräteisolation oder blockiertes WebRTC früh mit echten Geräten testen.

---

# Version 2: Ziehen und Ablegen (Entwurf, 17.12.2026)
Idee aus einem Spiel, das dir gefallen hat („Annas Bauecke“, Prinzip: Steine frei ziehen und ablegen, echte Physik). Wir übernehmen **nur das Prinzip**. Keine Bilder, Figuren oder Texte von dort. Alles in eigener Form im Olympia-Design.
Die Regeln aus Version 1 gelten weiter, außer dort, wo es unten ausdrücklich geändert wird.

## Ziel
Jedes Kind baut mit einem begrenzten Vorrat an Steinen verschiedener Form den höchsten Turm, der stehen bleibt. Alle Kinder bekommen **dieselben Steine in derselben Reihenfolge**, das ist fair.

## Für wen
Wie Version 1 (Klasse, Förderschule KME). Bedienung mit einem Finger, große Flächen, Bilder statt Text.

## Muss können
- **Steine:** 6 Formen aus Rechtecken zusammengesetzt: Balken, Quadrat, L, T, Kreuz, Dreieck-Dach. Jede Form hat eine feste Größe und eine eigene Farbe aus der Olympia-Palette.
- **Vorrat:** Pro Runde bekommt jedes Kind N Steine (Standard 8, an der Tafel einstellbar von 4 bis 12). Der nächste Stein liegt immer bereit, der Rest ist als kleine Vorschau sichtbar („noch 5“).
- **Gleiche Steine für alle:** Die Tafel schickt beim Rundenstart eine Zufallszahl („Samen“). Daraus entsteht überall dieselbe Folge von Steinen. Die Folge ist eine reine Funktion (Samen und N geben immer dieselbe Folge).
- **Bedienen:** Stein mit dem Finger ziehen, über dem Turm loslassen, dann fällt er. Ein großer Knopf „Drehen“ dreht den Stein um 90°. Ziehen geht nur im oberen Bereich über der Bauplatte, nicht bis in den Turm hinein.
- **Echte Physik** (Matter.js, wie jetzt): Steine rutschen, kippen, fallen. Steine, die von der Platte fallen, sind verbraucht und zählen nicht.
- **Höhe** = höchster ruhender Punkt des Turms (wie in Version 1). Zusätzlich zählt eine Höhe erst, wenn der Turm **1,5 Sekunden ruhig** steht, damit Schein-Höhen beim Wackeln nicht zählen.
- **Anzeige in cm:** 10 Spiel-Einheiten = 1 cm. Der größte erlaubte Wert bleibt 2000 Einheiten (200 cm). Auf iPad und Tafel steht „cm“.
- **Nochmal bauen:** Ein Knopf leert den Turm und gibt einen **neuen Vorrat** (neue Folge vom selben Samen-Strom, neue Zahl von der Tafel). Die beste Höhe der Runde bleibt für die Rangliste. So gibt es weiter „Neu anfangen“ (deine Wahl bei Einsturz). Die Einsturz-Regel „unter die Hälfte“ aus Version 1 fällt weg, die beste Höhe zählt einfach.
- **Tafel:** zeigt zu jedem Kind einen **kleinen Turm** (nicht nur Balken) in eigener Farbe, großer Name, große Zahl in cm, großer Timer. Rundenstart und Ende wie in Version 1.
- **Hilfe für Kinder:** Eine Anleitung als Bild (Hand zieht Stein auf Platte), kein langer Text, Vorlesen möglich.

## Darf nie passieren (zusätzlich zu Version 1)
- Ein iPad meldet eine Höhe, die mit dem Vorrat **gar nicht möglich** ist (zum Beispiel 190 cm mit 4 kleinen Steinen). Die Tafel rechnet aus Samen und N die größtmögliche Höhe aus und lehnt alles darüber ab.
- Zwei Kinder bekommen verschiedene Steine in einer Runde.
- Ein Kind kann mehr als N Steine pro Vorrat benutzen.
- Fremde Bilder, Figuren oder Texte aus dem Vorbild stecken im Spiel.
- Die Tafel verlässt sich auf Einsturz- oder Ruhe-Meldungen des iPads, ohne die Höhe zu prüfen.

## Fertig, wenn (prüfbare Sätze)
- Gleicher Samen und gleiche Anzahl ergeben dieselbe Folge von Steinen, anderer Samen eine andere.
- Die Folge enthält genau N Steine, nur erlaubte Formen.
- Die größtmögliche Höhe zu einer Folge ist die Summe der höchsten Maße der Steine (oder tiefer gerechnet: Summe der längsten Seiten). Eine gemeldete Höhe darüber wird abgelehnt, eine mögliche wird angenommen.
- Eine Höhe zählt erst, wenn der Turm 1,5 Sekunden ruhig steht, ein kurz höherer Wert beim Wackeln zählt nicht.
- „Nochmal bauen“: beste Höhe bleibt, aktuelle Höhe ist 0, Vorrat ist wieder N.
- Mehr als N Steine pro Vorrat können nicht abgelegt werden.
- Ein Stein kann nicht tiefer als der obere Bauplatz gezogen werden.
- 30 Geräte gleichzeitig: alle bekommen dieselbe Folge, Rangliste stimmt.
- Am echten iPad mit Kindern ausprobiert: Ziehen mit dem Finger klappt, Steine sind groß genug (das prüfst du selbst).

## Was von Version 1 bleibt
Verbindung (PeerJS, QR-Code), Namen, Nachrichten-Prüfung, Rangliste mit Gleichstand, Rundenstart und Timer, Datenschutz, Design.
Was ersetzt wird: das Schwingen und Tippen, die Einsturz-Regel „unter die Hälfte“, die Balken-Anzeige.

## Offene Punkte (deine Entscheidung)
1. Vorrat: 8 Steine als Standard in Ordnung? Soll es auch „unbegrenzt bis Zeit um“ geben?
2. Drehen: Reicht ein Knopf „Drehen“, oder lieber ganz ohne Drehen (einfacher)?
3. Gleiche Steine für alle: so gewollt, oder soll jedes Kind eigene bekommen?
4. Zeit: Reicht der Timer der Tafel (3 Minuten), oder zählt nur der Vorrat?
5. Töne und Figur: Darf es eine eigene kleine Figur oder ein Tier geben (selbst gezeichnet)? Töne an oder aus?
