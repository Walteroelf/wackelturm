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
