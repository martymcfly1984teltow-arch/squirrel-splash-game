# Squirrel Splash – Spiel und Steuerung

[V46 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v46/) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) · [Änderungen und Testprotokoll](V46_RELEASE.md) · [V45](V45_RELEASE.md) · [Meilenstein V42](MILESTONE_V42.md)

Im freien Spiel sammelst du Eicheln und fährst über Schanzen. Weiche den Tieren auf der Strecke und TNT aus. In der Story gelten die Ziele der gewählten Mission. Deine Bestleistung und der Fortschritt bleiben lokal gespeichert.

Zum Lenken eine freie Stelle gedrückt halten und seitlich ziehen. Beim Loslassen endet der Lenkimpuls. Ein zweiter Finger kann links unten den Boost halten. Im Deep Dive und beim Raketenflug bewegst du dich auch vertikal und diagonal. Die Pause findest du oben rechts.

Die Kachel „? / In Arbeit“ unten links ist deaktiviert. Zombie Run zeigt die Waldkarte, die erste Mission steht noch aus.

## Spezialfahrten in V46

Im freien Spiel erscheinen der Red Turbo Loop nach 20 und der Deep Dive nach 40 Sekunden Fahrzeit. Achte auf die angekündigte Spur. Die übrigen Objekte bleiben beim Anfahren, Vorbeifahren und Einfahren auf der Strecke. Beim Looping bekommt Sammy nach der Landung 1,5 Sekunden Boost ohne Energieverbrauch.

### Raketenflug in den Florida Keys

Nach 30 Sekunden Fahrzeit siehst du einen kleinen Tunnel mit leuchtenden Ringen und einem Raketensymbol. Dieser Bonus erscheint einmal auf der ersten Karte im freien Spiel. Du kannst daran vorbeifahren oder durch die Öffnung fahren. Dann bringen dich zwei Triebwerke über die Wolken.

Oben beginnt ein Countdown von 15 Sekunden. Ziehe deinen Finger in jede Richtung, auch diagonal. Sammle so viele braune Eicheln wie möglich. Sie zählen für deine Runde und für das Ergebnis des Flugs. Nach Ablauf der Zeit landet Sammy automatisch auf dem Wasser. Die Spieluhr läuft dann an derselben Stelle weiter. Die Start- und Landeanimationen zählen weder zur Flugzeit noch zur Fahrzeit.

### Deep Dive

Halte auf der schwarzen Schanze den Finger auf dem Bildschirm. Lenke schon im Sprung und ziehe beim Eintauchen weiter. Sammy bleibt steuerbar und kann ab dem Eintauchen sammeln. Die Tauchfahrt dauert 40 Sekunden. Folge der einzelnen Eichelreihe aus der Mitte des Strudels nach außen. Gefahren haben innerhalb der Spirale etwas mehr Abstand.

## Sammelobjekte und Everglades

- Zwei rote Eicheln bilden ein Herz mit runder Unterseite. Es füllt ein fehlendes Leben auf, bis du drei hast.
- Die Babyschildkröte paddelt an der Wasseroberfläche. Du erkennst sie am Blitz auf dem Panzer. Sie füllt den Boost um 40 Prozentpunkte auf, bis er voll ist.
- In den Everglades schwimmen Alligatoren und grüne Wasserschlangen an der Oberfläche und im Deep Dive. Achte auch auf TNT. In anderen Welten können dir weiterhin Haie begegnen.

## Archiv der früheren Spielbeschreibung

# Squirrel Splash – Testversion 32

**Stand 18.12.2026 · Testversion 32.** Neues Hauptmenü mit **Freies Spiel** und **Story**. Freies Spiel startet direkt die aus Version 31 bekannte Fahrt. Story öffnet einen getrennten Bildschirm, der noch nicht spielbar ist und ohne Punkte, Zeit oder Spielstandsänderung zum Hauptmenü zurückführt. Keine Handlung, Levels oder Story-Spielmechanik vorweggenommen. Fortschritt, Jetski-Lackierungen, Audio, Grafik, Küstenkorrektur und alle 27 V31-Module/Assets sind unverändert; dieselben Speicherschlüssel auf derselben Origin. Hauptmenü ist aus Pause und Ergebnis erreichbar; aus Pause wird die Runde nach Bestätigung beendet und bereits erzielter Fortschritt gespeichert.

131/131 automatisierte Tests bestanden. Keine direkte visuelle iPhone-Prüfung oder FPS-Messung, da lokale Preview-Verbindung nicht verfügbar. V32 noch nicht vom Boss abgenommen.

## Spielen
- [Aktuelle Testversion 32](../dist/v32/index.html)
- [GitHub Pages (nach erfolgreicher Auslieferung)](https://martymcfly1984teltow-arch.github.io/squirrel-splash-game/dist/v32/?v=32)
- [Bereits veröffentlichte ChatGPT-Sites-Spielseite](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v32/)
- [Testversion 31 – unveränderte Referenz](../dist/v31/index.html)

## Freies Spiel – bestehende V31-Spielweise

Sammy fährt automatisch auf seinem Jetski. Sammle schwimmende und fliegende Eicheln, nutze Schanzen, weiche Gefahren aus und überlebe möglichst lange. Mobil: links/rechts, Boost halten, Pause und Ton. Desktop: Pfeiltasten bzw. A/D, Leertaste für Boost, Escape für Pause. Vier Welten, 75/20/5 Prozent normale/silberne/goldene Eicheln, Haie, TNT, Alligatoren und seltene Kraken in letzter Stufe. Die statische Grafik läuft mit Three.js (MIT, Lizenz: [dist/LICENSE.txt](../dist/LICENSE.txt)).

Frühere freigegebene Versionen, insbesondere V31 mit Bootskorrektur, bleiben erhalten.
