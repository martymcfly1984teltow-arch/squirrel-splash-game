# Squirrel Splash – Story-Modus: Levelanforderungen auf der Kartenansicht

Status: Verbesserungswunsch / Konzept, noch nicht implementiert.

## Kartenansicht Level 1–10
- Beim Antippen eines Level-Symbols wird eine kompakte Anzeige der Anforderungen zum erfolgreichen Abschluss des jeweiligen Levels links oder rechts neben dem Symbol bzw. im verfügbaren Bildschirmbereich eingeblendet.
- Erneutes Antippen desselben Levels blendet die Anzeige wieder aus (Toggle). Beim Wechsel zu einem anderen Level werden dessen Anforderungen angezeigt; als vorläufige UI-Regel bleibt nur eine Anzeige gleichzeitig geöffnet.
- Smartphone-gerechte, gut lesbare Darstellung ohne Überdeckung wichtiger Kartenelemente. Die genaue Position richtet sich nach dem verfügbaren Platz.
- Die Anforderungsanzeige ist von der eigentlichen Level-Startaktion zu unterscheiden; konkrete Einbindung in die bestehende Navigation später prüfen.

## Erweiterbares Anforderungsset
- Pro Level die tatsächlich geltenden Abschlussanforderungen anzeigen, insbesondere normale, goldene und silberne Eicheln sowie Schanzen-Nutzung bzw. Sprungziele.
- Die verbindlichen Mengen für Florida Keys stehen in der Zielmatrix unten.
- Die Anzeige soll aus demselben levelspezifischen Regelset gespeist werden wie die spätere Prüfung der Levelerreichung, damit Anzeige und Spiellogik übereinstimmen.
- Das Regelset muss für neue Zieltypen und individuelle Anforderungen je Level erweiterbar sein. Konkrete neue Regeln, Mengen, Zählweise und Kombinationen werden später definiert.

## Florida Keys – Map 1, Levelziele 1–10 (verbindlich)

| Level | Normale Eicheln | Silberne Eicheln | Goldene Eicheln | Schanzen | Deep Dive |
|---|---:|---:|---:|---:|---|
| 1 | 25 | 15 | 5 | 2 | 0 |
| 2 | 50 | 30 | 10 | 5 | 0 |
| 3 | 75 | 35 | 20 | 5 | 1 Versuch |
| 4 | 100 | 50 | 30 | 5 | 1 Versuch |
| 5 | 100 | 55 | 45 | 7 | 1 Erfolg |
| 6 | 120 | 60 | 45 | 8 | 0 |
| 7 | 135 | 65 | 45 | 9 | 0 |
| 8 | 140 | 70 | 50 | 10 | 1 Erfolg |
| 9 | 145 | 75 | 55 | 10 | 1 Erfolg |
| 10 | 150 | 80 | 56 | 10 | 1 Erfolg |

- Diese vollständige Zielmatrix ersetzt die bisherigen Konzeptwerte für Florida Keys, einschließlich Level 3 und 4. Alle angegebenen Ziele eines Levels sind zu erfüllen.
- Deep Dive 0 bedeutet keine Pflicht, nicht ein Verbot der Teilnahme. Ein Versuch erfordert tatsächlichen Eintritt und Durchlauf; vorzeitiges Ausscheiden zählt. Ein Erfolg erfordert erfolgreichen Abschluss; genaue Erfolgsbedingung bleibt offen.
- Bei erfolgreichem Deep Dive zusätzlich 15 goldene Eicheln als Bonus gemäß bestehendem Konzept. Ob diese auf das goldene Eichelziel angerechnet werden, bleibt zu klären.
- Kartenanzeige unterscheidet Versuch, Erfolg und keine Pflicht eindeutig. Bestehender Spielcode bleibt unverändert.

## Einheitliche Zielanzeige (verbindlich)
- In jedem Level-Informationsfenster, einschließlich Level 3, die Zeilen für normale, silberne und goldene Eicheln, Schanzen und Deep Dive grundsätzlich gemeinsam anzeigen.
- Deep Dive auch dann sichtbar lassen, wenn kein Ziel dafür neu festgelegt ist; in der Konzeptansicht mit Gedankenstrich kennzeichnen. Die verbindliche Zielmatrix bestimmt die jeweilige Pflicht; Level 3 verlangt nun einen Versuch. Im späteren Spiel nicht erforderliche Ziele eindeutig als solche kennzeichnen.
- Deep-Dive-Versuch und erfolgreicher Abschluss bei Bedarf eindeutig unterscheiden.

## Story-Modus – Zeitlimit und dauerhafter Zielfortschritt (verbindlich)
- Jeder Levelversuch hat 180 Sekunden aktive reguläre Spielzeit. Automatische Special-Sequenzen und Deep Dive behalten ihre bisherigen Timer-Pausenregeln.
- Der Red Turbo Loop erscheint in jedem Story-Level mindestens einmal pro Versuch zu einem zufälligen Zeitpunkt innerhalb der verfügbaren Spielzeit; die bisherige feste 20-Sekunden-Regel gilt hierfür nicht. Weitere Auftritte, Zufallsfenster und Balancing bleiben offen. Faire Gelegenheit zur Nutzung sicherstellen.
- Werden nicht alle Levelziele innerhalb eines Versuchs erreicht, bleibt der bereits erzielte Zielfortschritt dauerhaft gespeichert und wird beim erneuten Versuch desselben Levels fortgesetzt. Jeder erneute Versuch erhält wieder 180 Sekunden aktive Spielzeit. Bereits erreichte Teilziele bleiben erfüllt; fehlende Mengen können über mehrere Versuche ergänzt werden.
- Erst wenn alle Ziele des Levels erfüllt sind, wird das nächste Level freigeschaltet. Fortschritt je Level getrennt speichern, auch über Spielneustarts hinweg. Keine Änderung der festgelegten Florida-Keys-Zielmatrix.
- Balancing (Spawnmengen, Zeitfenster, Schwierigkeit und genaue Zähl-/Speicherzeitpunkte) bleibt zur späteren Abstimmung offen.

## Abnahmekriterien
- Jedes Level 1–10 kann seine eigenen Anforderungen anzeigen.
- Zweites Antippen desselben Levels schließt die Anzeige.
- Angezeigte Ziele entsprechen den tatsächlich konfigurierten Abschlussanforderungen; spätere Regeländerungen werden berücksichtigt.

Nur Konzeptdokumentation; keine Änderungen am Spielcode oder bestehenden Levelwerten.
