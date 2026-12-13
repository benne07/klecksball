# Klecksball

Ein kleines Strand-Volleyballspiel im Browser: zwei Kleckse, ein Netz und ein Wasserball. Reines HTML, CSS und JavaScript, ohne Abhängigkeiten und ohne Build-Schritt.

## Spielen

Öffne `index.html` im Browser. Drei Modi gibt es:

- **Gegen KI**: drei Stufen (Leicht, Normal, Profi). Die KI passt ihre Spielweise im Match an dein Stellungsspiel und deine Schläge an.
- **Zu zweit**: beide an einer Tastatur.
- **Online**: eins gegen eins oder zwei gegen zwei (plus Zuschauer) über einen Einladungslink direkt im Browser per WebRTC (PeerJS) – ohne Konto und ohne eigenen Server. Im 2v2 füllt die KI freie Plätze adaptiv auf (inkl. Abstimmung auf den menschlichen Partner) und Teams lassen sich vor dem Anpfiff wechseln. Sowohl im 1v1 als auch im 2v2 kannst du per Knopf jederzeit in den Zuschauer-Modus wechseln (Standard: maximal 5 Zuschauer) oder einen freien bzw. KI-Platz übernehmen; sind weniger als 2 aktive Spieler im Feld, pausiert das Spiel automatisch. Läuft direkt auf Firebase Hosting, GitHub Pages oder jedem anderen statischen Webhost.

## Steuerung

| | Rot (links) | Blau (rechts) |
|---|---|---|
| Laufen | <kbd>A</kbd> <kbd>D</kbd> | <kbd>←</kbd> <kbd>→</kbd> |
| Springen | <kbd>W</kbd> | <kbd>↑</kbd> |
| Dash | Richtung 2× tippen (oder Dash-Taste + Richtung) | Richtung 2× tippen (oder Dash-Taste + Richtung) |
| Doppelsprung | in der Luft nochmal springen | in der Luft nochmal springen |
| Pause | <kbd>P</kbd> | <kbd>P</kbd> |

Gegen die KI (und online) steuerst du mit beiden Tastenbelegungen; springen geht zusätzlich mit der <kbd>Leertaste</kbd>, solange sie nicht anderweitig belegt ist. Beim ersten Start legst du deinen Spielernamen fest (gespeichert im Browser, änderbar unter **Einstellungen**); er erscheint über deinem Klecks, und der Name `AI` bleibt für Bots reserviert. Über einen Klick auf deinen Avatar oben rechts öffnest du das Menü mit **Skins & Kosmetiks** und den **Einstellungen**, gegliedert in die vier Reiter **Allgemein** (Spielername, Fehler & Netzwerk-Log), **Skins** (Map-Skin und Charakter-Kosmetik getrennt wählbar – nur für angemeldete Konten; im Gastmodus gilt immer der aktuelle Saison-Standard; im Online-Modus legt der Host die Map für alle fest, Charakter-Kosmetiks wählt jeder Spieler selbst für alle sichtbar), **Steuerung** (alle Steuertasten frei anpassen, optionale Dash-Taste, Doppeltippen für den Dash) und **Ton** (Soundeffekte an/aus sowie Lautstärkeregler mit Testton). Deine übrigen Einstellungen werden lokal im Browser gespeichert, ausgewählte Skins pro Konto in deinem Profil.

## Regeln und Spezialmoves

- Gewonnen hat, wer zuerst 15 Punkte mit 2 Punkten Vorsprung hat. Pro Seite sind höchstens drei Berührungen erlaubt.
- **Dash**: Triffst du den Ball im Dash, fliegt er schneller.
- **Feuerball**: Springen und in der Luft in den Ball dashen. Der Ball brennt und explodiert, wenn er im Sand landet.
- **Doppelsprung**: zählt wie ein Dash, der Ball fliegt schneller Richtung Netz.

## Power-ups

Ab und zu schweben Power-ups über dem Feld. Wer den Ball zuletzt berührt hat und damit eins trifft, bekommt es.

| Power-up | Wirkung | Dauer |
|---|---|---|
| Turbo | 40 % schneller laufen und dashen | 8 s |
| Sprungfeder | 15 % höher springen | 8 s |
| Feuerhand | jeder Schlag wird ein Feuerball | 6 s |
| Schneckenschleim | bremst den Gegner auf 60 % | 6 s |

## Optionales Konto (Anmelden, Registrieren & Avatar)

Zum Spielen reicht weiterhin allein ein Spielername (Gastmodus). Wer sich für spätere Errungenschaften ein Konto anlegen möchte, findet oben rechts jederzeit **Anmelden** und **Registrieren** (mit einem eindeutigen Spielernamen – unabhängig von Groß-/Kleinschreibung und nicht `AI` – sowie einem Passwort mit mindestens 6 Zeichen). Registrierst du dich im selben Browser mit demselben Namen, den du schon als Gast genutzt hast, wird dein bestehender Gast-Benutzer samt Online-1v1-Bestenlisten-Stand direkt in das Konto übernommen. Ein Klick auf den Avatar oben rechts öffnet jederzeit das Menü für **Skins & Kosmetiks**, **Einstellungen**, **Anmelden** / **Registrieren** (im Gastmodus) bzw. **Mein Konto** (zum Wechseln der Avatar-Farbe) und **Abmelden** (wenn angemeldet). Eigene Map-Skins und Charakter-Kosmetiks sind nur mit Konto freigeschaltet und werden pro Konto gespeichert (`users/{uid}`), sodass bei jeder Anmeldung automatisch deine zuvor gewählten Skins und dein Charakter geladen werden.

Für angemeldete Konten gibt es außerdem ein **Level- & XP-System** samt **Level-Belohnungen bis Level 10**: Jedes Konto startet mit **Level 1** (`0 XP`). Nach jeder beendeten Partie im Modus **Zu zweit** oder als aktiver Spieler im **Online 1v1 / 2v2** erhältst du XP (mehr für einen Sieg, weniger für eine Niederlage; **Spiele gegen die KI** sowie das Zuschauen geben keine XP). Dein aktuelles Level steht direkt als Plakette am Avatar, und im geöffneten Avatar-Menü (sowie unter **Mein Konto**) siehst du deinen XP-Balken mit `aktueller XP / benötigter XP`. Mit jedem Level-Aufstieg von **Level 2 bis Level 10** schaltest du neue Map-Skins (`Sonnenuntergang` auf Lvl 5, `Nachtstrand` auf Lvl 9), Ball-Skins (`Volleyball` auf Lvl 3, `Fußball` auf Lvl 6, `Wassermelone` auf Lvl 8, `Goldball` auf Lvl 10), Charakter-Kosmetiks (`Sonnenbrille` auf Lvl 2, `Basecap` auf Lvl 4, `Piratenhut` auf Lvl 7, `Krone` auf Lvl 10) und Klecks-Spuren (`Seifenblasen` auf Lvl 5, `Sternenstaub` auf Lvl 7, `Regenbogen` auf Lvl 9) frei. Im Fenster **Skins & Kosmetiks** sind alle Belohnungen vorab ausgegraut mit ihrem Freischalt-Level sichtbar.

## Online-1v1-Bestenliste & Spiel-Tracking (Firebase)

Im Online-1v1 erscheint nach jedem Match eine Bestenliste mit Platzierung, Spielernamen, gesamten Siegen (erster ist der Spieler mit den meisten Siegen) und durchschnittlich erzielten Toren pro Match. Die Gesamtpunkte (`totalPoints`) werden mitgespeichert, aber nicht angezeigt. Über den Knopf **Bestenliste** unten rechts neben den Spielmodi lässt sich jederzeit das vollständige Popup öffnen.

Zusätzlich werden alle abgeschlossenen Partien – also auch Spiele **gegen die KI** (inklusive Schwierigkeitsgrad), **Zu zweit** und **Online 2v2** – im Hintergrund in Firestore (`matches` und `player_stats`) mitgespeichert. Eine öffentliche Bestenliste gibt es weiterhin ausschließlich für **Online 1v1**.

### Einrichtung in der Firebase Console (kostenloser Spark-Tarif)

1. **Datenbank anlegen:** Im eigenen Firebase-Projekt unter **Build → Firestore Database → Datenbank erstellen** die **Standard Edition** (Datenbank-ID `(default)`) im **Produktionsmodus** wählen (z. B. Standort `eur3` oder `europe-west3`). *Hinweis: Firestore Standard bleibt im Spark-Tarif kostenlos; die Enterprise Edition erfordert den kostenpflichtigen Blaze-Tarif.*
2. **Anmeldemethoden aktivieren:** Unter **Build → Authentication → Anmeldemethode** die Anbieter **Anonym** (für Gast-Einträge in der Bestenliste) sowie **E-Mail/Passwort** (für optionale Spielerkonten) aktivieren.
3. **Sicherheitsregeln übernehmen:** Den Inhalt von [firestore.rules](firestore.rules) unter **Firestore Database → Regeln** einfügen und veröffentlichen (alternativ per `npx -y firebase-tools@latest deploy --only firestore`), damit neben `leaderboard_1v1` auch `users`, `usernames`, `matches`, `player_stats` und `net_logs` freigeschaltet sind.
4. **Zusammengesetzten Index anlegen:** Unter **Firestore Database → Indizes → Zusammengesetzt** einen Index für die Collection `leaderboard_1v1` mit `wins` (Absteigend) und `avgPoints` (Absteigend) anlegen (entspricht [firestore.indexes.json](firestore.indexes.json)). Fehlt der Index zunächst, sortiert der Client vorübergehend lokal nach.
5. **Web-App-Konfiguration eintragen:** In der Firebase Console unter **Projekteinstellungen → Deine Apps → Web-App (`</>`)** die Zugangsdaten kopieren und in [config.json](config.json) unter `"firebase"` eintragen.

### Vorbereitung für ein späteres eigenes Backend

Die Datenzugriffe laufen gekapselt über `LeaderboardStore` in [js/leaderboard.js](js/leaderboard.js). Sobald später ein eigenes Backend (z. B. Cloud Functions mit Firebase Admin SDK) die Ergebnisse validieren soll, reicht es, dort auf die Backend-Endpunkte umzustellen und in [firestore.rules](firestore.rules) `allow create` sowie `allow update` auf `false` zu setzen.

## Hosting mit Firebase Hosting

Klecksball ist für **Firebase Hosting** im kostenlosen **Spark-Tarif** vorbereitet (inklusive automatischem HTTPS unter `https://klecksball.web.app` und `https://klecksball.firebaseapp.com`). Da kein Build-Schritt nötig ist, wird das Projektverzeichnis direkt ausgeliefert – interne Dateien (`README.md`, `AGENTS.md`, `firebase.json`, `firestore.rules`, `firestore.indexes.json` und versteckte Dateien) werden über `ignore` in [firebase.json](firebase.json) automatisch ausgeschlossen.

### Einmalige Einrichtung in der Firebase Console

1. **Hosting aktivieren:** Im Projekt `klecksball` unter **Build → Hosting → Erste Schritte** Firebase Hosting einmalig aktivieren.
2. **Autorisierte Domains prüfen:** Unter **Build → Authentication → Einstellungen → Autorisierte Domains** sicherstellen, dass `klecksball.web.app` und `klecksball.firebaseapp.com` eingetragen sind (bei einer eigenen Domain diese dort zusätzlich ergänzen).

### Lokal testen & deployen (Firebase CLI)

Voraussetzung ist installiertes Node.js (für `npx`):

- **Bei Firebase anmelden:** `npx -y firebase-tools@latest login`
- **Lokal mit Hosting-Emulator testen (`http://localhost:5000`):** `npx -y firebase-tools@latest emulators:start --only hosting`
- **Vorschau-Kanal zum Testen vorab erstellen:** `npx -y firebase-tools@latest hosting:channel:deploy vorschau`
- **Live deployen (nur Hosting):** `npx -y firebase-tools@latest deploy --only hosting`
- **Alles zusammen deployen (Hosting + Firestore-Regeln & -Indizes):** `npx -y firebase-tools@latest deploy`
- **Optional (automatisches Deploy über GitHub Actions):** `npx -y firebase-tools@latest init hosting:github`

## Einstellungen (config.json)

In [config.json](config.json) stellst du Größen, Geschwindigkeiten, Regeln, Power-ups und die KI ein. Speichern, Seite neu laden, fertig. Fehlt ein Eintrag, gilt der Standardwert; ungültige oder unbekannte Einträge werden ignoriert und in der Browser-Konsole (F12) gemeldet.

**Wichtig:** Der Browser lädt `config.json` nur, wenn das Spiel über einen Webserver läuft. Öffnest du `index.html` per Doppelklick, spielt es mit den Standardwerten. Einen kleinen Webserver startest du im Spielordner zum Beispiel so und öffnest dann http://localhost:8000:

```
python -m http.server 8000
```

Geschwindigkeiten sind in Pixel pro Bild angegeben (das Spiel läuft mit 60 Bildern pro Sekunde), Zeiten in Sekunden, Größen in Pixel. Das Spielfeld ist im 1v1 800 × 450 Pixel groß (im 2v2 Online-Modus 1200 × 675 Pixel bei leicht erhöhtem Balltempo), das Netz steht in der Mitte.

| Eintrag | Bedeutung | Standard |
|---|---|---|
| `skins.map` | Map-Skin: `auto` (aktueller Saison-Skin, bis 27.12. Weihnachten, sonst Strand), `strand`, `weihnachten`, `sonnenuntergang` oder `nachtstrand` | `auto` |
| `skins.ball` | Ball-Skin: `auto` (passend zur Map), `wasserball`, `lebkuchen`, `volleyball`, `fussball`, `melone` oder `gold` | `auto` |
| `skins.character` | Charakter-Kosmetik: `auto` (aktueller Saison-Skin, bis 27.12. Weihnachtsmütze, sonst ohne), `none`, `santa`, `shades`, `cap`, `pirate` oder `crown` | `auto` |
| `skins.trail` | Klecks-Spur: `none` (Standard), `bubbles`, `stars` oder `rainbow` | `none` |
| `ball.radius` | Größe des Balls | 22 |
| `ball.gravity` | wie schnell der Ball fällt | 0.22 |
| `ball.hitSpeed` | Tempo nach einem normalen Schlag | 9.8 |
| `ball.maxSpeed` | Höchsttempo des Balls | 12.5 |
| `ball.dashFactor` / `ball.dashMaxSpeed` | Schlag im Dash oder Doppelsprung: Faktor und Höchsttempo | 1.4 / 15.5 |
| `ball.fireFactor` / `ball.fireMaxSpeed` | Feuerball: Faktor und Höchsttempo | 1.8 / 19.5 |
| `player.radius` | Größe der Kleckse | 34 |
| `player.runSpeed` | Lauftempo | 6 |
| `player.gravity` | wie schnell die Kleckse fallen | 0.5 |
| `player.jumpSpeed` / `player.doubleJumpSpeed` | Sprungkraft, Doppelsprung | 11.8 / 10.5 |
| `player.dashSpeed` | Tempo im Dash | 13 |
| `player.dashDuration` / `player.dashCooldown` | Länge eines Dashs, Pause bis zum nächsten (s) | 0.23 / 0.75 |
| `net.height` | Netzhöhe | 150 |
| `rules.pointsToWin` / `rules.winLead` | Punkte zum Sieg, nötiger Vorsprung | 15 / 2 |
| `rules.maxTouches` | Berührungen pro Seite | 3 |
| `powerUps.enabled` | Power-ups an oder aus | true |
| `powerUps.firstAfter` | erstes Power-up nach … s | 6 |
| `powerUps.intervalMin` / `intervalMax` | Abstand zwischen zwei Power-ups (s) | 8 / 13 |
| `powerUps.maxOnField` | höchstens so viele gleichzeitig | 2 |
| `powerUps.lifetime` | so lange schwebt eins, bevor es verschwindet (s) | 11 |
| `powerUps.<name>.duration` | Wirkdauer von `turbo`, `jump`, `slow`, `fire` (s) | 8 / 8 / 6 / 6 |
| `powerUps.<name>.factor` | Stärke von `turbo` (Tempo), `jump` (Sprung), `slow` (Bremse für den Gegner) | 1.4 / 1.15 / 0.6 |
| `ai.<stufe>.speed` | Lauftempo der KI im Verhältnis zum Spieler (`leicht`, `normal`, `profi`) | 0.66 / 0.86 / 1 |
| `ai.<stufe>.error` | wie weit die KI danebenliegt (Pixel) | 44 / 18 / 5 |
| `ai.<stufe>.reaction` | Reaktionszeit in Bildern | 15 / 7 / 2 |
| `ai.<stufe>.jumpChance` / `dashChance` / `fireChance` | Wahrscheinlichkeit für Sprung, Dash, Feuerball (0 bis 1) | |
| `online.maxSpectators` | Höchstzahl gleichzeitiger Zuschauer im 1v1 und 2v2 | 5 |
| `xp.win` / `xp.loss` | XP pro beendetem Match für angemeldete Konten bei Sieg bzw. Niederlage (nicht gegen KI) | 10 / 4 |
| `xp.levelBase` / `xp.levelStep` | Benötigte XP für Level 1→2 sowie zusätzlicher Anstieg je weiterem Level | 100 / 50 |
| `firebase.apiKey` / `authDomain` / `projectId` / `storageBucket` / `messagingSenderId` / `appId` | Web-App-Zugangsdaten aus der Firebase Console für die Online-1v1-Bestenliste | `""` |
| `firebase.collection` | Name der Firestore-Collection für die Online-1v1-Bestenliste | `"leaderboard_1v1"` |

Ein paar Werte sind begrenzt, damit ein Tippfehler das Spiel nicht unspielbar macht (zum Beispiel Ballgröße 6 bis 60, Netzhöhe 20 bis 330). Im Online-Modus sollten beide Spieler dieselben Einstellungen haben, sonst laufen die beiden Browser auseinander.

## Aufbau

```
index.html        Seite: Spielfeld, Knöpfe, Regeln
config.json       Einstellungen
css/style.css     Aussehen
js/config.js      Standardeinstellungen, Laden der config.json, gemeinsamer Spielzustand
js/skins.js       Skins & Kosmetiks, Saison-Standard, Vorschauen und Online-Sync-Helfer
js/audio.js       Töne
js/ui.js          Overlay, Punkteanzeige
js/leaderboard.js Online-1v1-Bestenliste (Firestore, Popup, Endstand)
js/tracking.js    Allgemeines Spiel-Tracking für alle Modi (Firestore, ohne Bestenliste)
js/account.js     Optionales Konto (Anmelden, Registrieren, Avatar, Profil)
js/game.js        Spielablauf und Physik: Ballwechsel, Punkte, Kleckse, Ball
js/ai.js          Computergegner
js/input.js       Tastatur, Touch-Tasten, Knöpfe
js/effects.js     Comic-Treffer, Partikel, Explosion
js/powerups.js    Power-ups
js/online.js      Online-Modus
js/render.js      Zeichnen auf dem Canvas
js/main.js        Hauptschleife, Moduswechsel, Start
firebase.json     Firebase-CLI-Konfiguration für Hosting und Firestore
.firebaserc       Standard-Firebase-Projekt (klecksball)
.gitignore        Lokale Firebase-Cache- und Log-Dateien von Git ausschließen
firestore.rules   Sicherheitsregeln für die Online-1v1-Bestenliste
firestore.indexes.json Zusammengesetzter Firestore-Index (wins, avgPoints)
```

Die Skripte sind normale `<script>`-Dateien ohne Module. So läuft das Spiel auch, wenn man `index.html` direkt per Doppelklick öffnet (dann mit den Standardeinstellungen). Sie teilen sich einen gemeinsamen Gültigkeitsbereich, deshalb ist die Reihenfolge der `<script>`-Tags in `index.html` wichtig: `config.js` zuerst, `main.js` zuletzt.

## Technik in Kürze

- Canvas mit festem 60-Hz-Takt, logische Größe 800 × 450, Töne über die Web Audio API.
- Online simuliert jeder Browser seinen eigenen Klecks selbst. Im 1v1 rechnet den Ball der Browser, auf dessen Seite er gerade ist; im 2v2 führt `Rot 1` den Ball sowie freie KI-Plätze für alle aus, während die Mitspieler ihre Eingaben senden und Treffer lokal vorausberechnen. Die gemessene Laufzeit wird vorausgerechnet, damit alle Kleckse flüssig wirken.
