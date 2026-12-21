# Squirrel Splash – Testversion 50 🐊

[V50 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v50/) · [Sumpfkönig direkt testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v50/?boss=3) · [Krake testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v50/?boss=2) · [Hai testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v50/?boss=1) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

21. Dezember 2026

## Der Sumpfkönig der Everglades

Nach 90 Sekunden Fahrzeit in den Everglades taucht im freien Spiel ein riesiger Alligator mit einer goldenen Krone auf. Die Uhr hält an und die Strecke wird frei. Sammy behält die Herzen aus der laufenden Runde.

1. **Blasenspur beobachten** – Wenn der König abtaucht, markiert ein roter Zahnkranz Sammys Spur. Zieh nach links oder rechts. Der Ring bleibt an Ort und Stelle. Nur der Biss im markierten Bereich kostet ein Herz, solange Sammy keinen Trefferschutz hat.
2. **Eichel holen** – Nach dem Angriff zieht sich der Alligator zurück. An der letzten Bissstelle schwimmt eine goldene Eichel. Fahre darüber, um sie zu laden. Sie dient als Munition und lässt den Eichelstand unverändert.
3. **Zurückwerfen** – Sobald der König wieder oben auf dem Spielfeld auftaucht, lenkst du Sammy unter ihn. Wird „Werfen“ türkis, tippe auf die Taste oder drücke die Leertaste. Die Eichel fliegt gerade nach oben. Wenn der König abtaucht, bevor du geworfen hast, behält Sammy die Eichel.
4. **Doppelbiss** – Nach drei Treffern zielt der König ein zweites Mal auf Sammys neue Position. Weiche auch dem zweiten Ring aus. Dann kannst du die nächste Eichel aufsammeln.
5. **Weiterfahrt** – Beim fünften Treffer taucht der Sumpfkönig ab. Drei Sekunden später beginnt die zehnsekündige Überfahrt zu Gulf Coast Sunset. Dort läuft das Endlosspiel weiter. Wenn Sammy sein letztes Herz verliert, endet die Runde.

Der separate Schnellstart „König testen“ beginnt mit drei Herzen und verändert den gespeicherten Fortschritt nicht. Das Sammy-Symbol öffnet weiterhin das Hauptspiel.

Der Hai in den Florida Keys und die Riesenkrake in Miami Beach bleiben erhalten. [V49 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v49/)

## Prüfung

Alle 699 automatisierten Tests bestanden. Auch die Prüfungen der acht mobilen Modelle und die vier Shaderprüfungen waren erfolgreich. Die Eingaben wurden simuliert. Ein Spieltest auf einem echten iPhone steht aus.

- Die Simulation der Touch-Steuerung schaffte sieben Ausweichmanöver, fünf Gegenwürfe und die Überfahrt zu Gulf Coast Sunset mit drei Herzen. Geprüft wurde auch der Wechsel von der Krake zum Sumpfkönig in derselben Runde.
- Bei 25, 30, 60, 90 und 120 Simulationsschritten pro Sekunde blieb jeder angekündigte Biss an seiner Position. Der zweite Biss zielte auf Sammys neue Spur.
- Tests deckten die Außenbahnen, einen verfehlten Wurf, einen Wurf im letzten Moment, die Pause während des Tauchgangs, den Verlust aller Herzen und den Neustart ab.
- Die drei Schnellstarts ließen den lokalen Spielstand im Test unverändert. Der reguläre App-Start, Teilen und Kopieren wurden ebenfalls geprüft.
- Für Hoch- und Querformat wurden Kameraprojektion, Kieferbewegung und Bissposition geprüft. Die 3D-Vorschau im Browser war nicht verfügbar. Das tatsächliche Bild und das Spielgefühl auf dem Gerät bleiben offen.

## Technischer Stand

- Der Kartenablauf in `dist/v50/index.html` startet nach 90 Sekunden im freien Spiel auf Karte 1 den Hai, auf Karte 2 die Krake und auf Karte 3 den Sumpfkönig. Begonnene Sprünge und Spezialfahrten enden zuerst. Der Story-Modus und die Endlosfahrt auf Karte 4 bleiben unverändert.
- `king-fight.js` verwaltet die Angriffe und Gegenwürfe. Der erste Biss kündigt sich 1,32 Sekunden vorher an. Bei zwei verbleibenden Lebenspunkten des Königs sinkt die Warnzeit auf 1,08 Sekunden. Der zweite Biss hat eine eigene Warnzeit von 0,94 Sekunden. Nur beim Zuschnappen prüft das Spiel die Position des Jetskis.
- Der König bleibt für den Gegenangriff 4,3 Sekunden an der Oberfläche, in Phase zwei 3,6 Sekunden. Ein rechtzeitig gestarteter Wurf darf noch landen. Beim Abtauchen bleibt geladene Munition erhalten. Der nächste Angriff erzeugt in diesem Fall keine zweite Eichel.
- `king-model.js` erzeugt Krone, Schuppen, Augen, Schwanz und die beiden Kiefer. `king-arena.js` bewegt den Alligator entlang der Blasenspur, zeichnet den Zahnkranz und übernimmt die Zielhilfe der bisherigen Kämpfe.
- `?boss=3` startet nach dem Countdown in den Everglades und unterbindet das Schreiben in den lokalen Spielstand. Die bisherigen Links mit `?boss=1` und `?boss=2` bleiben gültig.

## Prüfungen wiederholen

Im Projektordner laufen die automatischen Tests mit `node --test tests/*.test.mjs`. Die Modellprüfung startet mit `node scripts/v50/check_mobile_models.mjs`, die Shaderprüfung mit `python3 scripts/check-v50-glsl.py`.

## Praxistest auf dem iPhone

Öffne „Sumpfkönig direkt testen“ und tippe auf „König testen“. Achte beim ersten Biss darauf, wie gut sich der rote Zahnkranz unter Sammy erkennen lässt. Nach dem dritten Treffer warte auf den zweiten Ring und weiche erneut aus. Probiere einen Wurf kurz vor dem Abtauchen und prüfe nach dem Sieg, ob die Boost-Taste auf der letzten Karte wieder funktioniert.
