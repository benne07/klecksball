# Klecksball – Projektregeln

## Grundprinzipien
- **Keine Abhängigkeiten, kein Build-Schritt:** Reines HTML, CSS und Vanilla JavaScript. Keine Bundler, Transpiler oder npm-Pakete einführen.
- **Klassische `<script>`-Dateien ohne ES-Module:** Alle Dateien unter `js/` teilen sich den globalen Gültigkeitsbereich, damit `index.html` auch direkt per `file://` (Doppelklick) funktioniert. Keine `import`/`export`-Syntax verwenden.
- **Ladereihenfolge beachten:** In `index.html` muss `js/config.js` zuerst und `js/main.js` zuletzt eingebunden bleiben. Neue Skripte dazwischen einordnen.
- **Sprache:** UI-Texte, Kommentare, Commit-/Doku-Texte und Fehlermeldungen in der Konsole bleiben auf Deutsch.

## Konfiguration & Physik
- Standardwerte liegen in `CFG_DEFAULT` in `js/config.js`; `config.json` überschreibt sie beim Start. Bei neuen oder geänderten Konfigurationsfeldern `CFG_DEFAULT`, `config.json` (inkl. `CFG_LIMITS`, falls sinnvoll) und die Tabelle in `README.md` synchron halten.
- Spiellogik läuft mit festem 60-Hz-Takt (`FPS = 60`, logische Canvas-Größe `800 × 450`). Zeitabhängige Werte in Sekunden konfigurieren und über `sec(...)` umrechnen.

## Online-Modus (`js/online.js`)
- Läuft clientseitig über WebRTC (PeerJS) ohne eigenen Backend-Server.
- Host (Rot) führt Spielstand, Aufschlag und Power-ups; Änderungen an Physik, Power-ups oder Regeln auf Kompatibilität mit der Online-Synchronisation prüfen.

## Git & Workflow
- **Immer einen Branch erstellen:** Vor jeder Änderung am Code oder an der Konfiguration einen eigenen Git-Branch anlegen (nicht direkt auf `main` arbeiten).
- **Commits und Pushes abfragen:** Vor jedem `git commit` und `git push` ausdrücklich um Erlaubnis fragen.
- **PR nach dem Push:** Nach dem Push des Branches einen Pull Request (PR) erstellen.

## Testen
- **Immer testen (inkl. Antigravity-Browser-Test):** Jede Änderung muss vor Abschluss im integrierten Antigravity-Browser getestet werden (z. B. Starten des Spiels, Prüfen auf Konsolenfehler und Testen der geänderten Funktion).
- Für Tests mit `config.json` oder Online-Modus einen lokalen Webserver im Projektordner starten (z. B. `python -m http.server 8000`), da Browser `config.json` über `file://` blockieren.
- Bei Änderungen an Steuerung, UI oder Layout auch die Touch-Tasten und schmale Viewports prüfen.
