# Squirrel Splash auf dem Home-Bildschirm

[Spiel teilen oder als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

Öffne den Link auf dem iPhone in Safari. Tippe in der Safari-Leiste auf das Teilen-Symbol (Quadrat mit Pfeil nach oben) oder über die drei Punkte auf „Teilen“. Wähle im unteren Teil des Menüs „Zu Home-Bildschirm hinzufügen“. Falls vorhanden, aktiviere „Als Web-App öffnen“. Bestätige mit „Hinzufügen“. Über das Sammy-Symbol öffnet sich die aktuelle Testversion ohne Safari-Leiste.

Falls der Menüpunkt fehlt, lässt er sich über „Aktionen bearbeiten“ am Ende der Liste ergänzen. [Apple-Anleitung für Safari](https://support.apple.com/de-de/guide/iphone/iphea86e5236/ios)

„Spiel teilen“ und „Link kopieren“ auf der Seite geben den Einrichtungslink weiter. „Jetzt spielen“ öffnet V53 direkt. Das Symbol zeigt das neue „Squirrel Splash“-Motiv mit Sammy auf dem blauen Jetski. Wenn du noch die alte Grafik oder Spielversion siehst, füge die Einrichtungsseite erneut zum Home-Bildschirm hinzu. Prüfe deinen Spielstand, bevor du ein bisheriges Symbol entfernst. Die Web-App benötigt Internet und WebGL. Lokale Spielstände aus Safari werden bei der Einrichtung möglicherweise nicht übernommen. Die Installation auf dem Gerät muss der Nutzer bestätigen.

Für kurze Tests gibt es vier eigene Links, [Käpt’n Knackschere](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=4), [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=3), [Riesenkrake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=2) und [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=1). Alle starten mit drei Herzen und speichern keinen Fortschritt. Das Sammy-Symbol öffnet weiterhin das Hauptspiel.

## Technische Einzelheiten

- `dist/app/index.html` bietet die Einrichtung und den Link zum Teilen. Das Teilen übergibt die URL ohne Suchparameter oder Anker. Bei fehlender Unterstützung gibt es eine Kopierfunktion.
- `dist/app/manifest.webmanifest` startet `../v53/` im Modus `standalone`. Der Geltungsbereich umfasst die Spielseiten im selben Projekt. Öffnet ein Gerät stattdessen die Einrichtungsseite im App-Modus, übernimmt diese die Weiterleitung.
- Die feste Bildvorlage ist [Squirrel Splash](../dist/app/squirrel-splash.jpg). Für künftige Versionen bleiben dieses Motiv und die drei daraus exportierten Symbole erhalten, bis ein anderes Bild gewünscht wird. Das iPhone-Symbol liegt unter `dist/apple-touch-icon.png`. Die Web-App nutzt 192 und 512 Pixel. Für Vorschauen beim Teilen steht das vollständige Quadrat bereit.
- Im vollständigen Projekt bestanden 1.009 Tests. Fünf Prüfungen in `tests/app-launch.test.mjs` betreffen die Startadresse, die App-Symbole, den simulierten Startmodus und die Teilen- und Kopierfunktion. Die Installation auf einem echten iPhone steht aus.
