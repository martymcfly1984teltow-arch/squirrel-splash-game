# Squirrel Splash – erster Browser-Prototyp

## Spielidee
Ein eigenständiges, kleines Singleplayer-Jet-Ski-Spiel: Das Comic-Eichhörnchen Sammy fährt durch eine sonnige, tropische Küstenkulisse. Eine Runde dauert 60 Sekunden. Ziel ist es, möglichst viele Münzen einzusammeln.

## Steuerung
- **Links / rechts:** über Touch-Schaltflächen am unteren Bildschirmrand oder Pfeiltasten / A und D.
- **Gas:** erhöht die Geschwindigkeit.
- **Bremsen:** reduziert die Geschwindigkeit.
- **Springen:** erfolgt automatisch, wenn Sammy eine Schanze überfährt.

## Prototyp-Umfang
- Eine selbst gezeichnete Canvas-Spielszene mit Wasserverlauf, Lichtreflexen, Küstenlinie und Palmen.
- Eigenständig gezeichnetes Comic-Jet-Ski und Eichhörnchen.
- Zufällig erscheinende Münzen und Schanzen.
- Münzestand, Geschwindigkeitsanzeige, 60-Sekunden-Timer, Ergebnisansicht und Neustart.
- Keine externen Bibliotheken, Fonts, Bild-, Audio- oder sonstigen Drittanbieter-Assets.
- Für mobile Displays ausgelegt; Canvas-Pixelratio wird auf maximal 2 begrenzt, um die GPU-Last auf Mobilgeräten zu begrenzen.

## Starten und testen
Die Datei `index.html` ist der Einstiegspunkt. Für einen öffentlichen iPhone-Safari-Test muss das Repository über GitHub Pages oder einen anderen statischen HTTPS-Host veröffentlicht werden. Der Commit allein erzeugt noch keine öffentliche Spiel-URL.

## Bekannte Grenzen dieses ersten Prototyps
- Die Grafik ist eine performante 2D-Canvas-Illustration mit pseudo-3D-Perspektive, kein echtes 3D-Modell.
- Es gibt noch keine Kollisionen mit Hindernissen, Soundeffekte, Highscore-Speicherung oder einstellbare Schwierigkeitsgrade.
- Die Darstellung und Performance müssen auf einem echten iPhone in Safari geprüft und bei Bedarf optimiert werden.
- Die Schanzen- und Münzplatzierung ist zufallsbasiert; Balancing und Kollisionsgefühl sind noch Prototyp-Werte.

## Rechte- und Lizenzprüfung
Der Prototyp verwendet ausschließlich neu geschriebenen Code und direkt im Canvas gezeichnete, eigenständige Formen. Es werden keine externen Assets, Bibliotheken, Markenlogos oder fremden Spielinhalte eingebunden. „Squirrel Splash“ und „Sammy“ sind vorläufige Projektnamen; vor einer kommerziellen Veröffentlichung wäre eine gesonderte Markenrecherche sinnvoll. Dies ist eine technische Vorabkontrolle, keine Rechtsberatung oder Garantie weltweiter Rechtefreiheit.
