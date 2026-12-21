# Squirrel Splash – Testversion 51 🦀

[V51 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v51/) · [Krabbe direkt testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v51/?boss=4) · [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v51/?boss=3) · [Krake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v51/?boss=2) · [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v51/?boss=1) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

21. Dezember 2026

## Käpt’n Knackschere auf Gulf Coast Sunset

Nach 90 Sekunden Fahrzeit auf der vierten Karte trifft Sammy im freien Spiel auf den ersten Big Boss. Die Uhr hält an und die Strecke wird frei. Sammy behält die Herzen der laufenden Runde.

1. **Scherenfalle** – Achte auf die roten Wellen. Halte den Jetski zwischen den türkisen Linien, wenn die Welle bei Sammy ankommt. Zwei weiße Pfeile zeigen die sichere Lücke. Ein Treffer außerhalb der Lücke kostet ein Herz, solange kein Trefferschutz aktiv ist.
2. **Linke Schere** – Nach der Welle erscheint eine goldene Eichel in der Mitte der Lücke. Fahre darüber, lenke Sammy unter die markierte Schere und tippe auf „Werfen“, sobald die Taste türkis leuchtet. Alternativ drücke die Leertaste. Drei Treffer knacken die linke Schere.
3. **Rechte Schere** – Die Lücke wird enger. Drei weitere Treffer lassen die rechte Schere herunterhängen. Jetzt öffnet sich der Bauchpanzer.
4. **Perle** – Weiche zwei Wellen hintereinander aus. Für die zweite Welle wechselt die sichere Lücke die Seite. Hole dann die Eichel und triff die leuchtende Perle. Nach vier Treffern auf die Perle ist der Kampf gewonnen.
5. **Weiterfahrt** – Drei Sekunden nach dem Sieg geht es auf Gulf Coast Sunset weiter. Sammy hat für zwei Sekunden Trefferschutz und fünf Eicheln vor sich. Der Boss erscheint erst in einem neuen Lauf wieder.

Der Direktlink „Krabbe testen“ startet mit drei Herzen und lässt gespeicherte Rekorde und Fortschritt unverändert. Geladene Eicheln bleiben beim nächsten Angriff erhalten. Ein Fehlwurf verbraucht eine Eichel. Verliert Sammy das letzte Herz, endet die Runde.

Im fehlerfreien Testlauf dauerte der Kampf rund 60 bis 62 Sekunden. Mit derselben Steuerung benötigte Sammy für den Sumpfkönig rund 30 bis 31 Sekunden. Im Spiel hängt die Dauer davon ab, wie schnell die Würfe gelingen.

Die drei Mini-Bosse und die Story bleiben erhalten. [V50 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v50/)

## Prüfung

Alle 799 automatisierten Tests bestanden. Auch die Prüfungen der acht mobilen Modelle und die vier Shaderprüfungen waren erfolgreich. Die Eingaben wurden simuliert. Ein Spieltest auf einem echten iPhone steht aus.

- Der simulierte Touch-Durchlauf schaffte 14 Wellen und zehn gezielte Gegenwürfe mit allen drei Herzen. Die drei Phasen erforderten jeweils drei, drei und vier Treffer.
- Der Zeitvergleich nutzte 20, 30, 60, 90 und 120 Simulationsschritte pro Sekunde. Sammy fuhr mit der normalen Lenkgeschwindigkeit durch die Lücken und warf aus der Zielspur. Die Zeiten umfassen den Kampf vom Auftauchen bis zum letzten Treffer.
- Weitere Tests prüften die Außengrenzen der Lücke, Fehlwürfe auf die falsche Schere oder den geschlossenen Panzer, den Wurf im letzten Moment, Pause, Niederlage und Neustart.
- Nach dem Sieg blieb die Spielzeit erhalten. Sie lief nach drei Sekunden weiter. Im selben Lauf erschien die Krabbe kein zweites Mal. Der nächste Lauf enthielt die Begegnung wieder.
- Die vier Schnellstarts ließen den lokalen Spielstand unverändert. Der reguläre App-Start, Teilen und Kopieren wurden ebenfalls geprüft.
- Für Hoch- und Querformat wurden Kameraprojektion, Korridor und Zielpositionen geprüft. Die 3D-Vorschau im Browser war nicht verfügbar. Das tatsächliche Bild und das Spielgefühl auf dem Gerät bleiben offen.

## Technischer Stand

- In `dist/v51/index.html` berücksichtigt die Kartenlogik die vierte Karte bis zum ersten Sieg über die Krabbe. Die Hauptuhr pausiert während des Kampfes. Nach dem Sieg bleibt die Karte aktiv und die Uhr zählt ab der bisherigen Zeit weiter. Der nächste Start einer Runde setzt die Begegnung zurück.
- `crab-fight.js` verwaltet zehn Trefferpunkte in drei Gruppen. Die Breite der Lücke nimmt von 4,02 über 3,28 auf 2,92 Spieleinheiten ab. Die Welle erhält bei Bedarf zusätzliche Laufzeit, damit Sammy auch vom Rand mit einem Reaktionsspielraum von 0,39 Sekunden die Mitte erreichen kann.
- Nur die aktive Schere beziehungsweise die geöffnete Perle kann getroffen werden. Die Flugbahn bleibt auf der beim Wurf gewählten Spur. Bei geschlossenem Panzer bleibt die Eichel geladen. Ein rechtzeitig gestarteter Wurf darf noch landen.
- `crab-model.js` erzeugt Körper, Beine, Scheren, Hut und die beweglichen Panzerhälften. `crab-arena.js` stellt Wellen, Gasse und Zielring anhand derselben Positionen wie die Trefferprüfung dar.
- `?boss=4` führt nach dem Countdown zum Big Boss. Die bisherigen drei Schnellstarts bleiben aktiv. Alle vier lesen die gewählte Lackierung und unterbinden das Speichern von Fortschritt.

## Prüfungen wiederholen

Im Projektordner laufen die automatischen Tests mit `node --test tests/*.test.mjs`. Den Vergleich mit dem Sumpfkönig enthält `tests/v51-crab.test.mjs`. Die Modellprüfung startet mit `node scripts/v51/check_mobile_models.mjs`, die Shaderprüfung mit `python3 scripts/check-v51-glsl.py`.

## Praxistest auf dem iPhone

Öffne „Krabbe direkt testen“ und tippe auf „Krabbe testen“. Beobachte, ob die sichere Lücke und der Wechsel zwischen den Scheren gut zu erkennen sind. Nach dem sechsten Treffer musst du für die zweite Welle die Seite wechseln. Prüfe nach dem Sieg, ob die Boost-Taste wieder funktioniert und die Endlosfahrt weiterläuft.
