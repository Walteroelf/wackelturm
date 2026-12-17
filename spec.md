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

# Version 2: Ziehen und Ablegen (Entwurf 2, 17.12.2026, mit deinen Entscheidungen)
Idee aus einem Spiel, das dir gefallen hat („Annas Bauecke“). Wir übernehmen **nur das Prinzip**: Steine mit dem Finger greifen und ablegen, echte Physik. Keine Bilder, Figuren oder Texte von dort. Alles selbst gezeichnet im Olympia-Design.
Die Regeln aus Version 1 gelten weiter, außer dort, wo unten etwas anderes steht.

## Ziel
Jedes Kind baut bis zum Ende der Zeit auf dem eigenen iPad einen möglichst hohen Turm aus Steinen verschiedener Form. Alle Kinder bekommen **dieselben Steine in derselben Reihenfolge**. An der Tafel wachsen alle Türme **genau so, wie sie auf den iPads stehen**, nebeneinander in die Höhe.

## Für wen
Klasse (Förderschule KME), Lehrkraft an der Tafel. Bedienung mit einem Finger, große Flächen, Bilder statt Text. **Bis zu 15 Kinder** pro Raum, die Tafel zeigt 15 Türme nebeneinander.

## Muss können
- **Steine:** 6 Formen, aus Rechtecken zusammengesetzt: Balken, Quadrat, L, T, Kreuz, Dach. Jede Form hat feste Größe und eine Farbe aus der Olympia-Palette.
- **Unbegrenzter Vorrat bis zum Ende der Zeit.** Der nächste Stein liegt immer bereit, die nächsten zwei sind als kleine Vorschau zu sehen.
- **Gleiche Steine für alle:** Die Tafel schickt beim Rundenstart eine Zahl („Samen“). Daraus entsteht überall dieselbe, beliebig lange Folge. Der Stein Nummer *i* hat bei allen dieselbe Form (reine Funktion von Samen und *i*).
- **Natürliches Greifen statt Drehen-Knopf:** Der Stein hängt an der Stelle am Finger, an der man ihn berührt. Er schwingt und kippt beim Ziehen nach den Gesetzen der Physik mit (Matter.js `MouseConstraint`). Beim Loslassen fällt er und bleibt liegen, wie er liegt. Wer den Stein anders drehen will, greift ihn an einer anderen Stelle. Ziehen geht nur über der Bauplatte, nicht in den Turm hinein, und ein Stein kann nicht durch andere Steine geschoben werden.
- **Echte Physik:** Steine rutschen, kippen, fallen. Steine, die von der Platte fallen, sind weg und zählen nicht.
- **Höhe** = höchster ruhender Punkt des Turms. Eine Höhe zählt erst, wenn der Turm **1 Sekunde ruhig** steht (geändert am 17.12.2026, vorher 1,5). Anzeige in **cm** (10 Spiel-Einheiten = 1 cm, größter Wert 2000 Einheiten = 200 cm).
- **Beste Höhe** der Runde zählt für die Rangliste (wie in Version 1). Stürzt der Turm ein, baut das Kind einfach weiter, der Vorrat ist unbegrenzt. Die Einsturz-Regel aus Version 1 und ein „Nochmal bauen“-Knopf entfallen.
- **Zeit:** Die Lehrkraft stellt **1, 2, 3, 4 oder 5 Minuten** ein (Standard 3) und startet die Runde. Am Ende ist Schluss, es werden keine Steine mehr bewegt, die Rangliste bleibt stehen.
- **Tafel zeigt jeden Turm 1:1:** Das iPad schickt etwa 5-mal pro Sekunde die Liste seiner Steine (Nummer *i*, Form, Mitte x/y, Drehwinkel). Die Tafel zeichnet daraus den Turm in kleiner Form **mit denselben Steinen, Positionen, Winkeln und Farben** wie auf dem iPad, ohne eigene Physik. Der gezeigte Ausschnitt (Zoom, wenn der Turm hoch wird) wird auf iPad und Tafel **mit derselben Funktion** aus den Steinen berechnet. Dazu Name, Höhe in cm und die beste Höhe.
- **Höhe berechnet die Tafel selbst** aus den gemeldeten Steinen (nicht aus einer Zahl des iPads).
- **Kleine Figur** (selbst gezeichnet, ohne Vorlage): ein Baumeister, der am iPad-Rand mitfiebert und bei Meilensteinen (z. B. alle 20 cm) jubelt. Töne gibt es nicht, solange du sie nicht willst.
- **Hilfe für Kinder:** Eine Anleitung als Bild (Hand greift Stein und legt ihn auf die Platte), kein langer Text, Vorlesen möglich.

## Darf nie passieren (zusätzlich zu Version 1)
- Ein iPad kann eine Höhe vortäuschen, die die gemeldeten Steine nicht ergeben (die Tafel rechnet selbst).
- Ein gemeldeter Stein hat eine Form, die nicht zu seiner Nummer in der gemeinsamen Folge passt, oder Werte außerhalb des Spielfelds, oder es sind zu viele Steine in einer Nachricht (mehr als 60).
- Zwei Kinder bekommen verschiedene Steine in einer Runde.
- Zu viele oder zu große Nachrichten bringen die Tafel ins Stocken (Menge und Rate begrenzt).
- Fremde Bilder, Figuren oder Texte aus dem Vorbild stecken im Spiel.
- Der Turm auf der Tafel sieht anders aus als auf dem iPad.

## Fertig, wenn (prüfbare Sätze)
- Gleicher Samen und gleiche Nummer ergeben dieselbe Form, ein anderer Samen im Schnitt andere Formen. Alle Formen kommen vor, keine unbekannte.
- Eine Stein-Meldung mit unbekannter Form, falscher Form für die Nummer, Zahl außerhalb des Spielfelds, NaN, mehr als 60 Steinen oder doppelten Nummern wird abgelehnt.
- Die Tafel berechnet die Höhe aus den Steinen: bei ruhigen Steinen der höchste Punkt, bewegte oder abgestürzte zählen nicht. Eine mitgeschickte Höhenzahl wird ignoriert.
- Eine Höhe zählt erst nach 1 Sekunde Ruhe, ein kurz höherer Wert zählt nicht.
- Die Beste Höhe bleibt nach einem Einsturz erhalten.
- Die Funktion für den Ausschnitt (Zoom) liefert für dieselben Steine auf iPad und Tafel dasselbe Ergebnis, und der Turm bleibt immer ganz im Bild.
- Die Tafel zeichnet jede Stein-Liste mit denselben Positionen und Winkeln im richtigen Maßstab (Test über die Umrechnung iPad → Tafel).
- Die Runde lässt sich auf 1, 2, 3, 4 oder 5 Minuten einstellen, andere Werte werden abgelehnt. Nach Ablauf ändern Meldungen die Rangliste nicht mehr.
- Bis zu 15 Geräte pro Raum, ein 16. wird abgelehnt (mit klarer Meldung am iPad).
- Am echten iPad mit Kindern: Greifen und Ziehen mit dem Finger klappt, Steine sind groß genug, 15 Türme laufen flüssig an der Tafel (das prüfst du selbst).

## Was von Version 1 bleibt
Verbindung (PeerJS, QR-Code), Namen, Prüfung der Nachrichten, Rangliste mit Gleichstand, Datenschutz, Design, Matter.js, Rundenstart.
Ersetzt wird: Schwingen und Tippen, Einsturz-Regel, Balken-Anzeige, Höhenzahl vom iPad.

## Ehrliche Grenze
Die Tafel kann nicht nachrechnen, ob ein Stein wirklich so lag. Ein manipuliertes iPad könnte erfundene Steine melden, die zur Folge passen. Für ein Klassenspiel ist das in Ordnung, die Prüfungen oben fangen Fehler und grobe Tricks ab.

## Offene Punkte
1. Maximal 15 Kinder pro Raum in Ordnung? (Vorher hatten wir 30 getestet.)
2. Die kleine Figur: Baumeister (Mensch) oder ein Tier? Ich zeichne einfach und im Olympia-Stil.

---

# Version 2.1: Code wechseln und Abschluss-Übersicht (17.12.2026)
- **Code wechseln am iPad:** Vor und nach der Runde (nicht während des Bauens) gibt es einen Knopf „Anderer Code“. Er trennt die Verbindung und zeigt wieder die Anmeldung mit leerem Code-Feld. Der Name bleibt eingetragen.
- **Übersicht am Ende:** Wenn die Zeit um ist, bleiben **die Türme sichtbar** (keine Balken oder Liste). Über jedem Turm steht seine **beste Höhe** in cm und der Platz, der Turm mit dem höchsten Wert ist gelb hervorgehoben (Gewinner). Gleiche Höhe ergibt gleichen Platz.

## Fertig, wenn
- `finalList(room)` enthält jedes angemeldete Kind genau einmal, auch ohne Turm (0 cm).
- Sie ist nach bester Höhe sortiert; gleiche Höhe ergibt denselben Platz, der nächste Platz wird übersprungen (1, 1, 3).
- Die Höhe in cm ist die beste Höhe geteilt durch 10, gerundet.
- Die Liste ändert den Raum nicht.

# Version 2.2: Beste Stellung zählt (17.12.2026)
- Gemerkt wird immer der **höchste Stand, der mindestens 1 Sekunde wirklich ruhig stand**. Mit ihm werden **Höhe und Stellung der Steine** zusammen gespeichert.
- Am Ende zählt nur dieser Wert. Die Tafel zeigt **diese Stellung** (wie ein Foto des höchsten Turms), nicht den Turm, wie er am Schluss steht.
- Ein höherer Stand, der nur kurz oder in Bewegung war, ersetzt die Stellung nicht. Ein Einsturz löscht sie nicht.

## Fertig, wenn
- `bestTowerOf(room, id)` liefert die Steine des besten ruhigen Stands (als Kopie), nach Einsturz unverändert, für unbekannte Kinder eine leere Liste.

# Version 2.3: Rekord sichtbar machen (17.12.2026)
- Ruhezeit **1 Sekunde**, auf iPad und Tafel gleich.
- Auf dem iPad läuft oben im Spielfeld ein **Balken** mit: Er füllt sich in 1 Sekunde, solange der Turm still steht und **höher als der Rekord** ist. Bewegt sich etwas, springt er auf leer.
- Ist der Balken voll, zählt die neue Höhe als **Rekord**: kurzes „Rekord!“ und ein Rekordstrich (gelb) im Spielfeld. Die Zahl oben zeigt den **Rekord**, nicht die schwankende aktuelle Höhe.
- Entscheidend bleibt die Tafel: Sie berechnet den Rekord mit denselben Grenzen selbst.


---

# Ideen für die nächste Ausbaustufe (nur Fragen, noch nichts gebaut, 17.12.2026)
1. Wie sieht eine **Tastersteuerung** für den Wackelturm aus?
2. Wie sieht eine **Augensteuerung** aus?
3. Gibt es **weitere Spiele** nach diesem Prinzip, sodass es am Anfang eine **Spielauswahl** gibt?
