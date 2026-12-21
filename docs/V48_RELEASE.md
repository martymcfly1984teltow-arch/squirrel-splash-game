# Squirrel Splash – Testversion 48

[V48 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v48/) · [Hai direkt testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v48/?boss=1) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

Spieltest vom 21. Dezember 2026

## Der Bomben-Werfer

Der erste Hai der Florida Keys kehrt als großer Mini-Boss zurück. Nach 90 Sekunden Fahrzeit im freien Spiel verschwinden die gewöhnlichen Objekte und die Uhr hält an. Du behältst deine verbleibenden Herzen. Mit dem separaten Link „Hai direkt testen“ startest du nach dem Countdown mit drei Herzen. Dieser Testlauf schreibt keine Rekorde und keinen Fortschritt auf das Gerät.

1. **Ausweichen.** Steuere Sammy unten auf dem Wasser wie gewohnt mit dem Finger nach links oder rechts. Der Hai öffnet sein Maul. Eine halbe Sekunde vor dem Wurf zeigen Punkte und Zielmarkierungen an, wo die Geschosse landen. Rote Kreuze stehen für Feuerbälle, goldene Ringe für Eichelbomben. Jeder direkte Treffer kostet ein Herz, wenn kein Kollisionsschutz aktiv ist.
2. **Aufnehmen.** Warte, bis die goldene Eichel auf dem Wasser schwimmt. Fahre darüber, um sie automatisch zu laden. Sammy kann jeweils eine Eichel mitnehmen. Sie dient als Munition und erhöht den Eichelstand nicht.
3. **Zurückwerfen.** Die Boost-Taste heißt jetzt „Werfen“. Sobald sie goldgelb leuchtet, ist eine Eichel geladen. Richte die türkise Linie auf die Bahn des Hais. Wird die Taste türkis, ist der Moment für einen Wurf günstig. Tippe einmal oder drücke die Leertaste. Die Eichel fliegt gerade nach oben und behält die Spur vom Zeitpunkt des Wurfs.
4. **Zweite Phase.** Bei fünf bis drei Lebenspunkten wechselt der Hai zwischen Feuerbällen und Eicheln. Nach dem dritten Treffer schwimmt er schneller und wirft Zweiersalven. Schwimmende Eicheln bleiben jetzt 3,15 statt 4,65 Sekunden liegen. Nach jedem nicht tödlichen Treffer blinkt der Hai und ist eine Sekunde geschützt.
5. **Weiterfahrt.** Nach fünf Treffern taucht der Hai ab und alle Geschosse verschwinden. Drei Sekunden später beginnt die gewohnte zehnsekündige Überfahrt nach Miami Beach. Verlierst du das letzte Herz, endet die Runde. Die Story und die weiteren Karten erhalten keinen zusätzlichen Boss.

## Prüfung

Alle 539 automatisierten Tests im vollständigen Projekt bestanden. Dazu gehören 61 Prüfungen für V48 und vier für den App-Start. Die Tests simulieren den normalen Einstieg, den Schnellstart, einen vollständigen Sieg über die Touch-Steuerung, eine Niederlage, Pause, Neustart und den Übergang nach Miami Beach. Die Kampflogik wurde bei 25, 30, 60, 90 und 120 Bildern pro Sekunde getestet.

Alle acht Mobilmodelle und vier Shaderprogramme unter GLES 3 bestanden ihre Prüfungen. Die Laufzeittests verwenden reale Three.js-Geometrie mit einem simulierten Renderer. Separate Projektionen dienten der Sichtprüfung von Sammy, Hai, Feuerball, Eichelbombe und Warnringen. Die lokale Browservorschau war nicht verfügbar. Eine echte 3D-Fahrt auf dem iPhone und die Installation auf dem Home-Bildschirm stehen noch aus.

Die Spielversion liegt unter `dist/v48/`. Die Startseiten und das Manifest öffnen die reguläre V48. Die V47 und das bestehende Speicherformat bleiben erhalten.

## Veröffentlichung und Nachprüfung

Die öffentliche Spielseite läuft seit dem 21. Dezember 2026 auf Revision 33. Der Quellstand der Seite ist `36e80121cf5ee35980dfcc02ae50b6db242747e8`. Für V48, App und Einstieg stimmen alle 68 Dateien im Veröffentlichungspaket mit dem geprüften Stand überein.

- Der Spielordner `dist/v48` hat die Baum-ID `1c57c706474fd6624a22425146968a3d3e6246a0`.
- Der App-Ordner `dist/app` hat die Baum-ID `66b394f39a4814697d2cc75f9b049866325e869c`.
- Die Startseiten und das Manifest öffnen die reguläre V48. V47 bleibt unter [dem bisherigen Link](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v47/) erhalten.

Beim Aufruf von `/v48/?boss=1` lieferte der Server HTTP 200. Die Einrichtungsseite zeigte nach dem Neuladen „TESTVERSION 48“ und verlinkte auf `/v48/`. Im Testbrowser war WebGL deaktiviert. Der vollständige Kampf einschließlich Eingaben, Sieg und Übergang wurde in der Simulation geprüft.

Im vollständigen Projekt lassen sich die Tests mit `node --test tests/*.test.mjs`, `node scripts/v48/check_mobile_models.mjs` und `python3 scripts/check-v48-glsl.py` ausführen.
