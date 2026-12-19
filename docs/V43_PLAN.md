# Squirrel Splash – Entwicklungsauftrag V43

Stand: 19.12.2026. Umgesetzt und veröffentlicht. [Ergebnisse und Geräteprüfung](V43_RELEASE.md).

## Freigegebene Basis V42
Der Nutzer hat V42 nach praktischem Spieltest ausdrücklich freigegeben. Freie relative Touch-Steuerung ist verbindlicher Standard für das komplette Spiel. V42 unverändert erhalten; V40 bleibt historischer Meilenstein. [V42 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v42/). Laut V42-Dokumentation 285/285 automatisierte Tests und 8/8 Modelle geprüft; keine neue Testausführung für diesen Auftrag.

## V43 Umfang
- Race-Kachel im Hauptmenü durch großes Fragezeichen und Status „In Arbeit“ ersetzen. Keine Navigation zum Race; Cups und Training nicht zugänglich machen, auch direkte V43-Race-Einstiege absichern. Historischen Race-Code erhalten.
- Freies Spiel, Story und Zombie Run funktional unverändert lassen. Relative Touch-Steuerung aus V42 in Hauptspiel und Deep Dive unverändert bewahren; weitere aktive Modi bei späterer Entwicklung auf denselben Standard ausrichten. Boost links unten, Pause oben rechts.
- Kleine Rendering-Optimierungen bevorzugen: unnötige Updates und Berechnungen vermeiden, Partikelpuffer effizient nutzen, Wasser-/Schaumdarstellung nur risikoarm verfeinern. Keine umfangreiche Grafiküberarbeitung. Konkrete Änderungen erst nach Codeprüfung auswählen und dokumentieren; keine ungemessenen FPS-Gewinne behaupten.
- Keine Änderung an Spielphysik, Balancing, Regeln oder Speicherschlüsseln.

## Umsetzung und Abnahme

- [x] [V42 gesichert](MILESTONE_V42.md) und V43 separat angelegt.
- [x] Race einschließlich Training und Cups entfernt, direkten Einstieg abgesichert.
- [x] Darstellung des Wassers und Partikelverarbeitung angepasst.
- [x] 27 V43-Tests, Gesamtprüfung, acht Modelle und Shader geprüft.
- [x] V43 veröffentlicht, Versionskennung und Weiterleitung kontrolliert.
- [ ] Spieltest auf dem iPhone mit echtem Multitouch und Beurteilung der Bildqualität.

[V43 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v43/) · [Änderungen und Testprotokoll](V43_RELEASE.md) · [Meilenstein V42](MILESTONE_V42.md)
