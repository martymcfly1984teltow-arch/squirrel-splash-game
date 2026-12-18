# Squirrel Splash – Story-Modus: Levelanforderungen auf der Kartenansicht

Status: Verbesserungswunsch / Konzept, noch nicht implementiert.

## Kartenansicht Level 1–10
- Beim Antippen eines Level-Symbols wird eine kompakte Anzeige der Anforderungen zum erfolgreichen Abschluss des jeweiligen Levels links oder rechts neben dem Symbol bzw. im verfügbaren Bildschirmbereich eingeblendet.
- Erneutes Antippen desselben Levels blendet die Anzeige wieder aus (Toggle). Beim Wechsel zu einem anderen Level werden dessen Anforderungen angezeigt; als vorläufige UI-Regel bleibt nur eine Anzeige gleichzeitig geöffnet.
- Smartphone-gerechte, gut lesbare Darstellung ohne Überdeckung wichtiger Kartenelemente. Die genaue Position richtet sich nach dem verfügbaren Platz.
- Die Anforderungsanzeige ist von der eigentlichen Level-Startaktion zu unterscheiden; konkrete Einbindung in die bestehende Navigation später prüfen.

## Erweiterbares Anforderungsset
- Pro Level die tatsächlich geltenden Abschlussanforderungen anzeigen, insbesondere normale, goldene und silberne Eicheln sowie Schanzen-Nutzung bzw. Sprungziele.
- Beispiel: 50 normale Eicheln; weitere Mengen für goldene/silberne Eicheln und Schanzen sind noch nicht festgelegt. Das Beispiel ist kein verbindlicher Levelwert.
- Die Anzeige soll aus demselben levelspezifischen Regelset gespeist werden wie die spätere Prüfung der Levelerreichung, damit Anzeige und Spiellogik übereinstimmen.
- Das Regelset muss für neue Zieltypen und individuelle Anforderungen je Level erweiterbar sein. Konkrete neue Regeln, Mengen, Zählweise und Kombinationen werden später definiert.

## Abnahmekriterien
- Jedes Level 1–10 kann seine eigenen Anforderungen anzeigen.
- Zweites Antippen desselben Levels schließt die Anzeige.
- Angezeigte Ziele entsprechen den tatsächlich konfigurierten Abschlussanforderungen; spätere Regeländerungen werden berücksichtigt.

Nur Konzeptdokumentation; keine Änderungen am Spielcode oder bestehenden Levelwerten.
