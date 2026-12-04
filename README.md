# Klecksball

Ein kleines Strand-Volleyballspiel im Browser: zwei Kleckse, ein Netz und ein Wasserball. Das ganze Spiel steckt in einer einzigen Datei, [index.html](index.html), ohne Abhängigkeiten und ohne Build-Schritt.

## Spielen

Öffne `index.html` im Browser. Drei Modi gibt es:

- **Gegen KI**: drei Stufen (Leicht, Normal, Profi).
- **Zu zweit**: beide an einer Tastatur.
- **Online**: eins gegen eins über einen Einladungslink. Dieser Modus nutzt die Raum-Funktion von Claude-Artifacts und läuft daher nur, wenn das Spiel als Artifact auf claude.ai geöffnet ist (siehe `ART_URL` in `index.html`).

## Steuerung

| | Rot (links) | Blau (rechts) |
|---|---|---|
| Laufen | <kbd>A</kbd> <kbd>D</kbd> | <kbd>←</kbd> <kbd>→</kbd> |
| Springen | <kbd>W</kbd> | <kbd>↑</kbd> |
| Dash | Richtung 2× tippen | Richtung 2× tippen |
| Doppelsprung | in der Luft nochmal springen | in der Luft nochmal springen |
| Pause | <kbd>P</kbd> | <kbd>P</kbd> |

Gegen die KI steuerst du Rot mit beiden Tastenbelegungen, springen geht auch mit der <kbd>Leertaste</kbd>.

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

## Technik in Kürze

- Canvas mit festem 60-Hz-Takt, logische Größe 800 × 450, Töne über die Web Audio API.
- Online simuliert jeder Browser seinen eigenen Klecks selbst. Den Ball rechnet der Browser, auf dessen Seite er gerade ist. Rot führt Spielstand, Aufschlag und Power-ups. Die gemessene Laufzeit wird vorausgerechnet, damit der Gegner flüssig wirkt.
