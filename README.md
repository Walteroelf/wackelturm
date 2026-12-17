# Wackelturm
Klassenspiel für die ViewSonic-Tafel und iPads. Jedes Kind baut auf dem iPad einen wackeligen Turm, die Tafel zeigt alle Höhen live mit Rangliste. Spec: `spec.md`. Regeln für die KI: `CLAUDE.md`.

## So wird gespielt
1. Auf der Tafel `board.html` öffnen (QR-Code und 4-stelliger Code erscheinen).
2. Auf dem iPad den QR-Code scannen oder `play.html` öffnen, Code und Spitzname eingeben.
3. Auf der Tafel Minuten einstellen und „Runde starten“. Am iPad tippen, dann fällt der schwingende Block.
4. Höhe = höchster ruhender Block. Stürzt der Turm ein (unter die Hälfte seiner Spitze, ab Höhe 150), fängt das Kind neu an. Die beste Höhe zählt für die Rangliste.

## Veröffentlichen mit GitHub Pages (Schritt für Schritt)
Nur öffentlich machen, wenn du das willst. Im Repo liegen keine Geheimnisse und keine Echtdaten.
1. Auf github.com ein neues Repository `wackelturm` anlegen (Konto `walteroelf`).
2. Im Projektordner: `git remote add origin <Adresse des Repos>`, dann `git push -u origin main` (Branch ggf. vorher `git branch -M main`).
3. Auf GitHub: Settings → Pages → Branch `main`, Ordner `/ (root)` → Save.
4. Nach etwa einer Minute erreichbar unter `https://walteroelf.github.io/wackelturm/`. Auf der Tafel `.../board.html` öffnen.
5. Nach Änderungen an `js/*.js` die Nummer `?v=` in `board.html` und `play.html` erhöhen, damit keine alte Version aus dem Zwischenspeicher kommt.

## Lokal testen
Im Ordner `python3 -m http.server 8765` starten.
- Tests: `http://localhost:8765/tests/` (müssen alle grün sein, mehr als 0).
- Spiel ohne Internet im selben Browser: `board.html?net=bc` und `play.html?net=bc#CODE` in zwei Tabs.

## Technik und Datenschutz
- Die iPads schicken Name und Höhe per WebRTC direkt an die Tafel (PeerJS). Der öffentliche PeerJS-Server vermittelt nur den Verbindungsaufbau.
- Nur Spitznamen (höchstens 12 Zeichen, nur Text). Nichts wird gespeichert, kein Tracking, kein Konto, kein CDN.
- Blockiert das Schulnetz Verbindungen zwischen Geräten, hilft ein Hotspot oder die Freigabe von `0.peerjs.com` (Port 443) und WebRTC/UDP.
- Bibliotheken liegen in `lib/` (PeerJS, qrcode-generator, Matter.js, alle MIT, siehe `lib/README.md`).

## Änderungsprotokoll
- 17.12.2026 v0.3: Turmspiel mit Matter.js. Höhe und Einsturz in `logic.js`, 27 Tests. Startseite, README mit Veröffentlichungs-Anleitung.
- 17.12.2026 v0.4 (iPad): Stein greifen, ziehen, loslassen (Physik wie am Finger), unbegrenzter Vorrat, gleiche Steine für alle, Vorschau, Baumeister-Figur. Regeln in `logic.js`. Zum Üben ohne Tafel: `play.html?solo`.
- 17.12.2026 v0.4 (Tafel): bis zu 15 Türme nebeneinander, jeder 1:1 wie auf dem iPad; Zeit 1–5 Minuten; Höhe rechnet die Tafel selbst; 16. Kind wird abgelehnt. Zum Anschauen ohne iPads: `board.html?demo`.
- 17.12.2026 Aufgeräumt: Einsturz-Regel und alte Höhen-Meldung aus Version 1 samt 23 überholten Tests entfernt. 45 Tests, alle grün.
- 17.12.2026 Veröffentlicht: github.com/Walteroelf/wackelturm, Seite walteroelf.github.io/wackelturm/. Auf der Übersichtsseite unter „Fragmente und in Arbeit“ eingetragen.
- 17.12.2026 v0.5: Neues Aussehen. Startseite mit zwei großen Karten, Anmeldung in der Mitte (mit QR-Code steht der Code schon da), iPad mit Himmel, Wiese und Ablagefächern, Tafel mit großem QR-Code und Namen vor dem Start, danach Türme mit Platz 1 bis 3, Zeitbalken und „Neue Runde“.
- 17.12.2026 v0.7: Ein Turm zählt nach 1 Sekunde Ruhe (vorher 1,5). Am iPad füllt sich oben ein Balken, solange der Turm still und höher als der Rekord ist. Ist er voll: „Rekord!“, und ein gelber Rekordstrich bleibt im Bild. 53 Tests grün.
- 17.12.2026 v0.6.2: Die Tafel merkt sich den höchsten Stand, der mindestens 1,5 Sekunden ruhig stand, samt Stellung der Steine. Am Ende zählt nur dieser Wert, und es wird genau dieser Turm gezeigt (nicht der eingestürzte). 52 Tests grün.
- 17.12.2026 v0.6.1: Am Ende bleiben die Türme sichtbar (keine Balkenliste). Über jedem Turm stehen Platz, Name und beste Höhe, der Gewinner ist gelb mit dickem Rand. Name und Höhe stehen in zwei Zeilen, damit auch bei 15 Kindern alles lesbar ist.
- 17.12.2026 v0.6: Am iPad gibt es vor und nach der Runde den Knopf „Anderer Code“. Am Ende zeigt die Tafel eine Übersicht mit allen Kindern und ihrer besten Höhe (gleiche Höhe = gleicher Platz). 48 Tests grün.
- 17.12.2026 v0.5.5: Steine noch einmal 25 Prozent größer, Bauplatte breiter, etwas weniger Reibung. (Ein T-Stück gibt es seit v0.5.3 nicht mehr.)
- 17.12.2026 v0.5.4: Alle Steine 40 Prozent größer, Bauplatte etwas breiter, Fächer angepasst.
- 17.12.2026 v0.5.3: Einfachere Steine: nur noch vier Rechtecke (Balken, Quadrat, flache Platte, Säule), keine L-, T-, Kreuz- und Dachform mehr. Das stapelt sich leichter.
- 17.12.2026 v0.5.2: Leichter gebaut: Steine fallen langsamer, haften stark aufeinander und rutschen kaum noch.
- 17.12.2026 v0.5.1: Für Rechtshänder: der Stein, der gerade verbaut wird, liegt rechts bereit, die nächsten zwei liegen links in der Vorschau, der Baumeister steht links.
- 17.12.2026 v0.2: Verbindung (Tafel, QR-Code, iPad-Beitritt, Runde mit Timer, Rangliste).
- 17.12.2026 v0.1: Spielregeln (`js/logic.js`) mit 20 Tests.
