# Wackelturm – Regeln für die KI
Zuerst lesen: `spec.md` (Ziel, „Darf nie passieren“, „Fertig, wenn“) und `/Users/chris/Documents/Claude-Projekte/BAUANLEITUNG.md`, `FAEHIGKEITEN.md`.

- Der Nutzer ist kein Entwickler: Deutsch, kurz, einfach. Jede Änderung in drei Sätzen erklären.
- Erst planen, dann Tests (rot sehen), dann bauen. Eine Aufgabe pro Auftrag. **Keinen Test ändern, damit er grün wird.**
- Läuft als reine Webseite ohne Build, offline-fähig, auf dem iPad (Safari) und an der ViewSonic-Tafel. Kein CDN: Bibliotheken liegen in `lib/` (PeerJS, qrcode aus `../mathe-runde/lib/`, Matter.js) mit `lib/README.md` (Version, Lizenz).
- Verbindung: PeerJS wie `../mathe-runde/js/net.js` (`hostRoom` / `joinRoom`), Testbetrieb mit `?net=bc`.
- Datenschutz: nur Spitznamen, nichts speichern, kein Tracking. Eingaben nur als Text (`textContent`), nie als HTML.
- Design: Olympia 1972 (`design.css` aus `../mathe-runde/`).
- Regeln der App stehen als reine Logik in `js/logic.js` (testbar ohne Browser-Oberfläche).
- Tests starten: Server `python3 -m http.server 8000` in diesem Ordner, dann `http://localhost:8000/tests/` öffnen. Es müssen mehr als 0 Tests grün sein.
- Git: lokal, Checkpoint vor jedem Auftrag, Diff lesen vor dem Commit. Änderungsprotokoll mit Datum in der README.
