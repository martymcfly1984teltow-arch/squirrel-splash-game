# Squirrel Splash 🐿️🌴

Ein kleines, eigenständiges Jet-Ski-Browsergame mit Sammy. Sammle Münzen, fahre über die Wellen und nimm die Schanzen!

## Spielen

Nach Aktivierung von GitHub Pages ist das Spiel hier erreichbar:

https://martymcfly1984teltow-arch.github.io/squirrel-splash-game/

## Steuerung

- **Mobil:** Links-/Rechts-Tasten zum Lenken, **GAS** zum Beschleunigen und **BREMSEN** zum Verlangsamen.
- **Desktop:** Pfeiltasten oder A/D zum Lenken, Pfeil hoch/Leertaste für Gas, Pfeil runter für Bremse.
- Eine Runde dauert 60 Sekunden. Sammle so viele Münzen wie möglich.

## Technik

Das Spiel besteht aus einer einzelnen HTML-Datei mit Canvas, CSS und JavaScript. Es verwendet keine externen Bibliotheken, Schriftarten, Bilddateien oder Audio-Assets.

## Veröffentlichung

In den Repository-Einstellungen unter **Settings → Pages** die Quelle **Deploy from a branch**, Branch **main** und Ordner **/(root)** auswählen und speichern.

## Hinweis

Dies ist ein Prototyp. Die Darstellung und Steuerung sollten zusätzlich auf einem echten iPhone in Safari getestet werden.


## Vereinbarung für Testversionen

Für jede zukünftige Testversion gilt verbindlich folgender Ablauf:

1. Jede Testversion erhält eine fortlaufende, eindeutige Versionsnummer (aktuelle Veröffentlichung: **Testversion 13**).
2. Zu jeder Version werden das Veröffentlichungsdatum mit Uhrzeit und Zeitzone sowie die Änderungen und die konkreten Testhinweise dokumentiert.
3. Vor dem Versenden des Testlinks wird geprüft, dass der neue Stand im öffentlichen Repository gespeichert ist und die öffentlich ausgelieferte Datei den erwarteten Versionsstand enthält. Der GitHub-Pages-Deployment-Status wird, soweit verfügbar, ebenfalls geprüft.
4. Jeder Testlink erhält einen eindeutigen Versionszusatz (zum Beispiel einen Query-Parameter), damit möglichst nicht versehentlich eine zwischengespeicherte ältere Fassung geladen wird.
5. Falls GitHub Pages die neue Fassung noch nicht ausliefert, wird das ausdrücklich vermerkt. In diesem Fall wird nicht behauptet, die neue Version sei bereits live.
6. Der Nutzer testet ausschließlich den zuletzt mitgeteilten Versionslink. Rückmeldungen werden der entsprechenden Versionsnummer zugeordnet.

**Ziel:** Beide Seiten können jederzeit nachvollziehen, welcher Code veröffentlicht wurde und welche konkrete Version auf dem iPhone getestet wird. Eine Version gilt erst dann als erfolgreich getestet, wenn der Nutzer das Ergebnis auf seinem Gerät bestätigt hat.


## Testprotokoll

### Testversion 13

- **Veröffentlicht:** 17.12.2026, 14:26 Uhr (Europe/Berlin)
- **Datei:** `gameplay.html`
- **Änderung gegenüber dem vorherigen Stand:** sichtbare Kennzeichnung der Testversion im HUD; der veröffentlichte Gameplay-Code enthält außerdem die zuletzt vorgenommenen Korrekturen an der Bewegung, Weltmatrix-Aktualisierung und Entfernung von Objekten.
- **Bitte testen:** Auf dem iPhone in Safari prüfen, ob Haie, TNT, Rampen und Münzen sichtbar auf Sammy zufahren, ihn passieren und Kollisionen zeitlich nachvollziehbar sind. Besonders auf sichtbare Bewegung der Hindernisse achten.
- **Status:** Veröffentlichung im öffentlichen Repository gespeichert; Auslieferung durch GitHub Pages und iPhone-Test noch zu bestätigen.
