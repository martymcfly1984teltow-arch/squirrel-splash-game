# Squirrel Splash – Entwicklungsauftrag V43

Stand: 19.12.2026. Status: beauftragt, noch nicht implementiert oder veröffentlicht.

## Freigegebene Basis V42
Der Nutzer hat V42 nach praktischem Spieltest ausdrücklich freigegeben. Freie relative Touch-Steuerung ist verbindlicher Standard für das komplette Spiel. V42 unverändert erhalten; V40 bleibt historischer Meilenstein. [V42 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v42/). Laut V42-Dokumentation 285/285 automatisierte Tests und 8/8 Modelle geprüft; keine neue Testausführung für diesen Auftrag.

## V43 Umfang
- Race-Kachel im Hauptmenü durch großes Fragezeichen und Status „In Arbeit“ ersetzen. Keine Navigation zum Race; Cups und Training nicht zugänglich machen, auch direkte V43-Race-Einstiege absichern. Historischen Race-Code erhalten.
- Freies Spiel, Story und Zombie Run funktional unverändert lassen. Relative Touch-Steuerung aus V42 in Hauptspiel und Deep Dive unverändert bewahren; weitere aktive Modi bei späterer Entwicklung auf denselben Standard ausrichten. Boost links unten, Pause oben rechts.
- Kleine Rendering-Optimierungen bevorzugen: unnötige Updates und Berechnungen vermeiden, Partikelpuffer effizient nutzen, Wasser-/Schaumdarstellung nur risikoarm verfeinern. Keine umfangreiche Grafiküberarbeitung. Konkrete Änderungen erst nach Codeprüfung auswählen und dokumentieren; keine ungemessenen FPS-Gewinne behaupten.
- Keine Änderung an Spielphysik, Balancing, Regeln oder Speicherschlüsseln.

## Umsetzung und Abnahme
1. V42 unveränderlich sichern und V43 separat ableiten; Versionsanzeigen und Pfade konsistent aktualisieren.
2. Menü, direkte Race-Einstiege, freie Touch-Steuerung einschließlich Loslassen, Boost mit zweitem Finger und Pause prüfen. Story, Deep Dive, Zombie Run und Speicherverhalten auf Regressionen prüfen.
3. Automatisierte Tests ausführen, Grafik/FPS soweit möglich vergleichen, Ergebnisse und Einschränkungen dokumentieren.
4. Erst nach erfolgreicher Veröffentlichung den tatsächlichen V43-Testlink prüfen und im README sowie in einem V43-Releasebericht vermerken. iPhone-Abnahme durch Nutzer bleibt erforderlich.

## Offene Punkte
Implementierung, separate Meilenstein-Sicherung V42, Tests, Veröffentlichung und Geräteabnahme stehen aus. Die Versionsnummer V43 folgt der freigegebenen V42; die zwischenzeitliche Erwähnung von V30 wird als mutmaßlicher Versprecher behandelt, nicht als Auftrag zum Rücksprung.
