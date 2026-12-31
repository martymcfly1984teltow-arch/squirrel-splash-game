# Gesicherter Ausgangsstand vom 31. Dezember 2026

Die eigenständige Entwicklung von **Sammy Waldlauf** beginnt mit V01. Ausgangspunkt ist die zuletzt gemeinsam veröffentlichte Spielfassung V68. Diese Trennung bewahrt die Möglichkeit, später ausdrücklich ausgewählte Änderungen wieder in ein gemeinsames Spiel zu übernehmen.

| Stand | Eindeutige Referenz | Zweck |
| --- | --- | --- |
| GitHub-Hauptzweig bei der Trennung | `main` · `395e676289ea7ee72bae9ac5b5aa26670268289c` | Bisherige Historie mit V60 unverändert erhalten |
| Vollständiges damaliges Quellprojekt | Veröffentlichungsstand 67 · `0ba52f6e96d13a96cc7a327a5a8a0ce4d2ec1e44` | Gemeinsames Spiel V68 mit älteren Versionen |
| GitHub-Sicherung | `archiv-gesamtspiel-v68` · `0d98a9ad3b56c275f6d30d71c2726641a5941e2e` | Gemeinsame V68 einschließlich beider Spiele, ihrer benötigten Ressourcen und Versionshinweise |
| Aktive Entwicklung | `sammy-waldlauf` · Spielversion V05 | Eigene Startseite, eigener Webauftritt, nur Waldlauf Level 0 |

Die beiden neuen Zweige im Repository `martymcfly1984teltow-arch/squirrel-splash-game` haben den bisherigen GitHub-Stand V60 als gemeinsamen Vorfahren. Ihre Arbeitsverzeichnisse enthalten jeweils einen gezielt zusammengestellten Dateibaum. Der vollständige historische Quellstand bleibt zusätzlich am ursprünglichen Veröffentlichungsort. Die Spielressourcen des Archivs unter `dist/` summieren sich auf 52.637.739 Byte. Die rund 22,8 MB von V01 beziehen sich auf dieselbe Art von Dateisumme. Ein Git-Klon kann darüber hinaus die Geschichte anderer Zweige enthalten.

## Spätere Zusammenführung

1. Einen Integrationszweig vom gesicherten Stand des Gesamtspiels anlegen. Den Archivzweig als Vergleichsstand bewahren.
2. Die Spiellogik aus `dist/` des Waldlaufs mit `dist/v68/waldlauf/level0/` des Archivs vergleichen. Gemeinsame Waldgrafiken und Schriften lagen unter `dist/v68/waldlauf/assets/`. Der Einstieg, die Portrait-Ansicht und die Speicheranbindung sind in V01 eigenständig. Wegen der unterschiedlichen Verzeichniswurzeln beim direkten Git-Merge insbesondere auf gelöschte Dateien im Hauptspiel achten.
3. Das Hauptmenü des Gesamtspiels separat anbinden. Vor dem Veröffentlichen die Rückkehr aus Pause, Sieg, Kobel und Modellansicht sowie die Spielstände beider Fassungen testen.
4. Eine neue gemeinsame Fassung nur auf ausdrücklichen Wunsch bereitstellen. Die laufende Ausgabe für den Wald bleibt unabhängig.

## Zuordnung der Spielstände

| Inhalt | Ursprünglicher Schlüssel | Waldlauf V01 bis V05 |
| --- | --- | --- |
| Weg | `wald66.wilde-pfade` | `sammy-waldlauf.trail.1` |
| Kobel | `wald68.kobel.1` | `sammy-waldlauf.nest.1` |
| Hammer | `wald68.schatz.hammer` | `sammy-waldlauf.hammer.1` |
| Abschluss | `squirrel-splash-waldlauf-level0-v2` | `sammy-waldlauf.completed.1` |
| Ton | `squirrel-splash-sound` | `sammy-waldlauf.sound` |
| Kamera | `squirrel-splash-waldlauf-kamera` | `sammy-waldlauf.camera` |

Git sichert den Entwicklungsstand. Der persönliche Fortschritt liegt getrennt davon im Gerät. Der Browser trennt diese Daten nach Webadresse. Das gemeinsame Dateiformat von V01 bis V05 verwendet die Kennung `sammy-waldlauf` und Formatnummer 1. Für einen späteren Import aus der ursprünglichen Adresse braucht es dort einen passenden Export der Waldwerte und die Auswahl der Datei durch den Spieler. Vorhandene Stände nur nach Bestätigung überschreiben.
