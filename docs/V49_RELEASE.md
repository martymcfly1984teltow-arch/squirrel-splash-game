# Squirrel Splash – Testversion 49 🐙

[V49 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v49/) · [Krake direkt testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v49/?boss=2) · [Hai direkt testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v49/?boss=1) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

21. Dezember 2026

## Die Riesenkrake von Miami Beach

Nach 90 Sekunden Fahrzeit in Miami Beach taucht im freien Spiel eine violette Riesenkrake mit einem kleinen Seestern auf. Die Uhr hält an und die Strecke wird frei. Sammy behält die Herzen aus der laufenden Runde.

1. **Ausweichen** – Ein roter Strudel markiert Sammys Spur. Zieh nach links oder rechts. Die Markierung bleibt an derselben Stelle. Nur der Aufprall kostet ein Herz, wenn Sammy noch im roten Kreis ist und keinen Trefferschutz hat.
2. **Eichel holen** – Sobald sich die Tentakel zurückgezogen haben, schwimmt eine goldene Eichel an der ersten markierten Stelle. Fahre darüber, um sie zu laden. Sie zählt als Munition und lässt den Eichelstand unverändert.
3. **Zurückwerfen** – Lenke Sammy unter die Krake. Wenn „Werfen“ türkis wird, tippe auf die Taste oder drücke die Leertaste. Die Eichel fliegt gerade nach oben. Nach einem Treffer ist die Krake eine Sekunde geschützt.
4. **Doppelschlag** – Ab dem dritten Treffer erscheinen zwei Strudel. Die Arme schlagen um 0,32 Sekunden versetzt zu. Die erste Warnzeit sinkt von 1,08 auf 0,81 Sekunden. Zum Einsammeln bleiben jetzt rund 3,4 Sekunden.
5. **Weiterfahrt** – Beim fünften Treffer taucht die Krake ab. Nach drei Sekunden beginnt die gewohnte zehnsekündige Überfahrt in die Everglades. Wenn Sammy sein letztes Herz verliert, endet die Runde.

Der separate Schnellstart „Krake testen“ beginnt mit drei Herzen und schreibt weder Rekorde noch Fortschritt auf das Gerät. Über das Sammy-Symbol öffnet sich das normale Hauptspiel.

Der Hai in den Florida Keys bleibt der erste Mini-Boss. Die Story, der Raketenflug, der Deep Dive und die Wasserschlangen in den Everglades bleiben erhalten. [V48 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v48/)

## Prüfung

Alle 612 automatisierten Tests bestanden. Auch die Prüfungen der acht mobilen Modelle und die vier Shaderprüfungen waren erfolgreich. Die Eingaben wurden simuliert. Ein Spieltest auf einem echten iPhone steht aus.

- Der Test mit simulierten Fingerbewegungen erreichte mit fünf Würfen und allen drei Herzen die Everglades. Weitere Tests prüfen, dass der Hai und die Krake in derselben Runde getrennte Zustände haben.
- Bei 25, 30, 60, 90 und 120 Simulationsschritten pro Sekunde wurden die einzelnen und doppelten Schläge geprüft. Die erste Markierung bleibt nach dem Ausweichen auf ihrer Spur. Ein Treffer ist nur beim Aufprall möglich.
- Stehenbleiben führte zum Verlust aller drei Herzen. Pause, Neustart, Verfehlen, Verfall der Eichel und die Wiederherstellung der Boost-Taste wurden geprüft.
- Die Schnellstarts für beide Mini-Bosse ließen die lokalen Speichereinträge im Test unverändert. Der reguläre App-Start, Teilen und Kopieren wurden ebenfalls geprüft.

Der öffentliche Schnellstart lieferte HTTP 200 und zeigte „TESTVERSION 49“. Auf der App-Seite verweist „Jetzt spielen“ auf die reguläre V49. Der Testbrowser hat WebGL deaktiviert. Die Prüfung der 3D-Szene umfasste Geometrie und Kameraprojektion. Das tatsächliche Bild auf dem iPhone und das Spielgefühl beim Ausweichen bleiben offen.

## Technischer Stand

- Der Kartenablauf in `dist/v49/index.html` startet nach 90 Sekunden im freien Spiel auf Karte 1 den Hai und auf Karte 2 die Krake. Eine laufende Spezialfahrt endet zuerst. Geschichte und weitere Karten behalten ihren bisherigen Ablauf.
- `octopus-fight.js` verwaltet die Abfolge aus Auftauchen, Bewegung, Zielmarkierung, Aufprall, Rückzug, Gegenwurf und Trefferpause. Bei zwei verbleibenden Lebenspunkten wechselt die Krake zur zweiten Phase.
- `octopus-model.js` erzeugt Körper, Augen, Seestern, sechs kurze Arme und zwei bewegliche Tentakel. Die Animation verwendet dieselben Geometriepuffer und Instanzen für die Saugnäpfe in jedem Bild.
- `octopus-arena.js` setzt die Strudel und die Trefferwellen auf die Wasserfläche. Eichel, Zielhilfe und Kameraposition nutzen auch die Funktionen aus `boss-arena.js`. Die Spiellogik des Hais in `boss-fight.js` blieb unverändert.
- `?boss=2` überspringt die Fahrt nach Miami Beach und deaktiviert Speicherzugriffe zum Schreiben. `?boss=1` startet weiter beim Hai. Die App startet ohne Abfrageparameter.

## Prüfungen wiederholen

Im Projektordner laufen die automatischen Tests mit `node --test tests/*.test.mjs`. Die Modellprüfung startet mit `node scripts/v49/check_mobile_models.mjs`, die Shaderprüfung mit `python3 scripts/check-v49-glsl.py`.

## Auf dem iPhone ausprobieren

Öffne „Krake direkt testen“ und tippe auf „Krake testen“. Achte beim ersten Schlag darauf, wie gut sich der rote Kreis neben Sammy erkennen lässt. Nach dem dritten Treffer erscheinen zwei Kreise. Probiere, ob du zwischen beiden hindurchkommst und die Eichel an der ersten Stelle rechtzeitig erreichst. Prüfe nach dem Sieg, ob die Boost-Taste wieder funktioniert.
