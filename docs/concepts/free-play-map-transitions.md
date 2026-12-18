# Squirrel Splash – Freies Spiel: Map-Übergänge

**Status:** Anforderung für die nächste Weiterentwicklung; noch nicht implementiert.

## Ziel
Im Modus „Freies Spiel“ soll der Spieler beim Wechsel zwischen den vier Maps mehr Zeit bekommen und die Landschaftswechsel entspannt erleben können.

## Anforderungen
- Bei jedem Übergang zwischen den vier Maps eine kurze Zwischensequenz einplanen.
- Dauer zunächst mindestens 10 Sekunden pro Übergang. Der Wert soll später einfach angepasst werden können.
- Während der gesamten Zwischensequenz befinden sich keine Hindernisse, Sammelobjekte oder sonstigen Gameplay-Objekte im Wasser. Bereits vorhandene Objekte dürfen nicht in den Übergangsbereich hineinragen; neue Objekte erst nach Ende der Sequenz erscheinen lassen.
- Den bereits vorhandenen schönen, fließenden visuellen Übergang beibehalten und bei allen Map-Wechseln gleichbleibend gestalten.
- Die Zwischensequenz dient als kurze Erholungsphase, bevor das normale Spiel mit Sammelobjekten und Hindernissen auf der nächsten Map weitergeht.

## Für die nächste Umsetzung
Die bestehende Übergangslogik und das Objekt-Spawning prüfen. Die Übergangsdauer konfigurierbar machen und sicherstellen, dass der gesamte Übergangsabschnitt mindestens 10 Sekunden frei von Gameplay-Objekten bleibt. Alle Übergänge zwischen den vier Maps im freien Spiel testen.

Diese Datei dokumentiert die gewünschte Änderung; der bestehende Spielcode bleibt unverändert.
