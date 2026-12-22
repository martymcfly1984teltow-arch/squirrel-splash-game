# Squirrel Splash auf dem Home-Bildschirm

[Spiel teilen oder als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

Öffne den Link auf dem iPhone in Safari. Tippe in der Safari-Leiste auf das Teilen-Symbol (Quadrat mit Pfeil nach oben) oder über die drei Punkte auf „Teilen“. Wähle im unteren Teil des Menüs „Zu Home-Bildschirm hinzufügen“. Falls vorhanden, aktiviere „Als Web-App öffnen“. Bestätige mit „Hinzufügen“. Über das Sammy-Symbol öffnet sich die aktuelle Testversion ohne Safari-Leiste.

Falls der Menüpunkt fehlt, lässt er sich über „Aktionen bearbeiten“ am Ende der Liste ergänzen. [Apple-Anleitung für Safari](https://support.apple.com/de-de/guide/iphone/iphea86e5236/ios)

„Spiel teilen“ und „Link kopieren“ auf der Seite geben den Einrichtungslink weiter. „Jetzt spielen“ öffnet V52 direkt. Wenn ein älteres Symbol weiterhin eine frühere Version startet, füge die Einrichtungsseite erneut zum Home-Bildschirm hinzu. Die Web-App benötigt Internet und WebGL. Lokale Spielstände aus Safari werden bei der Einrichtung möglicherweise nicht übernommen. Die Installation auf dem Gerät muss der Nutzer bestätigen.

Für kurze Tests gibt es vier eigene Links, [Käpt’n Knackschere](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=4), [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=3), [Riesenkrake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=2) und [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=1). Alle starten mit drei Herzen und speichern keinen Fortschritt. Das Sammy-Symbol öffnet weiterhin das Hauptspiel.

## Technische Einzelheiten

- `dist/app/index.html` bietet die Einrichtung und den Link zum Teilen. Das Teilen übergibt die URL ohne Suchparameter oder Anker. Bei fehlender Unterstützung gibt es eine Kopierfunktion.
- `dist/app/manifest.webmanifest` startet `../v52/` im Modus `standalone`. Der Geltungsbereich umfasst die Spielseiten im selben Projekt. Öffnet ein Gerät stattdessen die Einrichtungsseite im App-Modus, übernimmt diese die Weiterleitung.
- Die drei PNG-Größen sind aus der vorhandenen Sammy-Grafik `dist/v39/previews/sammy-hero.webp` exportiert. V51 bleibt unverändert. Es gibt keinen Offline-Cache und keine native App-Store-Version.
- Im vollständigen Projekt bestanden 902 Tests. Vier Prüfungen in `tests/app-launch.test.mjs` betreffen die Startadresse, die App-Symbole, den simulierten Startmodus und die Teilen- und Kopierfunktion. Die Installation auf einem echten iPhone steht aus.
