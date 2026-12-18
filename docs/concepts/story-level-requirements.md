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

## Florida Keys – Map 1, Levelziele 1–10

| Level | Normale Eicheln | Silberne Eicheln | Goldene Eicheln | Schanzen | Deep Dive |
|---|---:|---:|---:|---:|---|
| 1 | offen | offen | offen | offen | offen |
| 2 | offen | offen | offen | offen | offen |
| 3 | 50 | 25 | 25 | 5 | nicht neu festgelegt |
| 4 | offen | offen | offen | offen | 1 Versuch |
| 5 | offen | offen | offen | offen | offen |
| 6 | offen | offen | offen | offen | offen |
| 7 | offen | offen | offen | offen | offen |
| 8 | offen | offen | offen | offen | offen |
| 9 | offen | offen | offen | offen | offen |
| 10 | offen | offen | offen | offen | offen |

- Offen bedeutet hier nicht neu spezifiziert; bestehende Ziele werden dadurch nicht aufgehoben.
- Level 3: alle vier genannten Ziele erreichen.
- Level 4: einen Deep Dive tatsächlich antreten und durchlaufen; auch ein vorzeitiges Ausscheiden zählt als Versuch. Bloßes Erscheinen der Schanze zählt nicht. Ein erfolgreicher Abschluss ist für dieses Ziel nicht erforderlich.
- Neuer separater Zieltyp: Deep Dive erfolgreich überwunden. Bei erfolgreichem Abschluss zusätzlich 15 goldene Eicheln als Bonus; nicht für einen bloßen Versuch oder vorzeitiges Ausscheiden. Die konkrete Erfolgsbedingung und spätere Levelzuordnung dieses Erfolgsziels bleiben offen. Bonus ist keine zusätzliche Sammelanforderung für Level 4.
- Die Kartenanzeige unterscheidet Versuch, erfolgreichen Abschluss und Bonus klar.

## Einheitliche Zielanzeige (verbindlich)
- In jedem Level-Informationsfenster, einschließlich Level 3, die Zeilen für normale, silberne und goldene Eicheln, Schanzen und Deep Dive grundsätzlich gemeinsam anzeigen.
- Deep Dive auch dann sichtbar lassen, wenn kein Ziel dafür neu festgelegt ist; in der Konzeptansicht mit Gedankenstrich kennzeichnen. Keine zusätzliche Pflicht für Level 3 ableiten. Im späteren Spiel nicht erforderliche Ziele eindeutig als solche kennzeichnen.
- Deep-Dive-Versuch und erfolgreicher Abschluss bei Bedarf eindeutig unterscheiden.

## Abnahmekriterien
- Jedes Level 1–10 kann seine eigenen Anforderungen anzeigen.
- Zweites Antippen desselben Levels schließt die Anzeige.
- Angezeigte Ziele entsprechen den tatsächlich konfigurierten Abschlussanforderungen; spätere Regeländerungen werden berücksichtigt.

Nur Konzeptdokumentation; keine Änderungen am Spielcode oder bestehenden Levelwerten.
