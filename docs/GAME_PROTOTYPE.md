# Squirrel Splash – Spiel und Steuerung

[V44 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v44/) · [Änderungen und Testprotokoll](V44_RELEASE.md) · [V43](V43_RELEASE.md) · [Meilenstein V42](MILESTONE_V42.md)

Im freien Spiel sammelst du Eicheln und fährst über Schanzen. Weiche Haien, Alligatoren und TNT aus. In der Story gelten die Ziele der gewählten Mission. Deine Bestleistung und der Fortschritt bleiben lokal gespeichert.

Zum Lenken eine freie Stelle gedrückt halten und seitlich ziehen. Beim Loslassen endet der Lenkimpuls. Ein zweiter Finger kann links unten den Boost halten. Im aktiven Deep Dive bewegst du dich auch vertikal und diagonal. Die Pause findest du oben rechts.

Die Kachel „? / In Arbeit“ unten links ist deaktiviert. Zombie Run zeigt die Waldkarte, die erste Mission steht noch aus.

## Spezialfahrten in V44

Im freien Spiel erscheint der Red Turbo Loop nach 20 Sekunden Fahrzeit und der Deep Dive nach 40 Sekunden. Achte auf die Spur in der Meldung. Die übrigen Objekte bleiben beim Anfahren, Vorbeifahren und Einfahren auf der Strecke. Im Looping beschleunigt Sammy am Ausgang und erhält nach der Landung 1,5 Sekunden Boost ohne Energieverbrauch. Auf der schwarzen Schanze folgt der automatische Schub direkt beim Auffahren. Nach dem Eintauchen beginnt die gewohnte Steuerung im Strudel nach vier Sekunden.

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
