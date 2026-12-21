# Squirrel Splash – Testversion 47

[V47 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v47/) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

Spieltest vom 21. Dezember 2026

## Jagd nach der goldenen Eichel

Fahre im freien Spiel in den Florida Keys nach 30 Sekunden Fahrzeit in den Raketentunnel. Halte den Finger auf einer freien Stelle und ziehe ihn in jede Richtung. Der Countdown läuft erst, wenn Sammy über den Wolken ist.

- **Sekunde 0 bis 5** – Folge der goldenen Eichel. Jede braune Eichel zählt für die Runde und erhöht das Tempo um eine Stufe, bis du sechs erreicht hast.
- **Sekunde 5 bis 10** – Fliege durch die drei Leuchtringe. Jeder Ring gibt zwei Tempostufen. Eine Gewitterwolke kostet eine Stufe und bremst Sammy kurz. Gesammelte Eicheln und Leben bleiben erhalten.
- **Sekunde 10 bis 15** – Die Musik wird schneller, die Triebwerke leuchten stärker. Halte das Tempo bei 6/6 und berühre die goldene Eichel, sobald „Jetzt die goldene Eichel fangen!“ erscheint. Du kannst bis zum Schluss fehlende Stufen sammeln. Ein Treffer bringt einmalig 50 zusätzliche Eicheln. Ohne Treffer behältst du deine Ausbeute.

Sammy landet automatisch und hat danach kurz Kollisionsschutz. Die Uhr der Karte steht während des Raketenflugs still. Im gesamten Flug gibt es keinen Lebensverlust.

## Auf dem Wasser

- **Eichelmagnet** – Das rote Hufeisen mit der kleinen Eichel zieht drei Sekunden lang alle nahen braunen, silbernen und goldenen Eicheln an, auch über dem Wasser. Ein weiterer Magnet startet die drei Sekunden neu. Pausen und Spezialfahrten halten die Restzeit an. Herz, Schildkröte und Magnet kommen pro drei Bonusplätzen je einmal in zufälliger Reihenfolge vor.
- **Adlerjagd** – Pro Karte sind zwei zufällig angesetzte Angriffe vorgesehen. Der Schatten kündigt den Sturzflug an. Beim roten Ausrufezeichen legt der Adler die Angriffsspur fest. Du hast eine Sekunde, um seitlich auszuweichen oder kurz den Boost zu drücken. Ein Treffer kostet auf dem Wasser ein Leben. Der Adler wartet mit dem Anflug, wenn eine Spezialfahrt bevorsteht.

## Prüfung

Alle 478 automatisierten Tests im vollständigen Projekt bestanden. Darunter sind 50 Tests zur Spielversion 47 und vier zur Web-App. Die Tests simulieren Touch-Eingaben im Hoch- und Querformat, den Flug mit und ohne Fang, die einmalige Gutschrift, Magnetdauer, Pausen, seitliches Ausweichen, Boost und Adlertreffer. In zusätzlichen Simulationen mit 25, 30, 60, 90 und 120 Bildern pro Sekunde erscheinen Looping, Raketentunnel und Deep Dive nach 20, 30 und 40 Sekunden Fahrzeit.

Die acht Mobilmodelle und vier Shaderprogramme unter GLES 3 bestanden ihre Prüfungen. Die Laufzeittests verwenden reale Three.js-Geometrie und einen simulierten Renderer. Separate Projektionen dienten der Sichtprüfung von Sammy, Adler, Schatten, Magnet und Flugfeld. Eine Fahrt und die Installation auf einem echten iPhone stehen noch aus.

Die Spielversion liegt unter `dist/v47/`. Die Startseiten und das Manifest öffnen V47. V46, der Deep Dive mit der Spirale nach außen, die grünen Wasserschlangen und das bestehende Speicherformat bleiben erhalten.

## Veröffentlichung und Nachprüfung

Die öffentliche Spielseite läuft seit dem 21. Dezember 2026 auf Revision 32. Der Quellstand der Seite ist `d224beaaf2d3c4fa10d057a46cbb4bfe0683f912`. Für V47, App und Einstieg stimmen alle 66 Dateien im Veröffentlichungspaket mit dem geprüften Stand überein.

- Der Spielordner `dist/v47` hat die Baum-ID `748087c7181877249fc2e33b1aafb66050e41c9d`.
- Der App-Ordner `dist/app` hat die Baum-ID `be70a44ff7f5e75bd19d578380c9fd25912e5d3b`.
- Die Startseiten und das Manifest öffnen V47. V46 bleibt unter [dem bisherigen Link](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v46/) erhalten.

Der direkte Aufruf zeigte „TESTVERSION 47“ mit HTTP 200. Auf der Einrichtungsseite stand dieselbe Version und „Jetzt spielen“ führte zu `/v47/`. Die lokale Browservorschau war nicht verfügbar. Im Testbrowser war WebGL deaktiviert. Die Prüfung per Touch erfolgte daher in der Simulation.

Im vollständigen Projekt lassen sich die Tests mit `node --test tests/*.test.mjs`, `node scripts/v47/check_mobile_models.mjs` und `python3 scripts/check-v47-glsl.py` ausführen.
