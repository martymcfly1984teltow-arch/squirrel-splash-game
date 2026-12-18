# Squirrel Splash – Special 02: Deep Dive

Status: Konzeptentwurf, noch nicht implementiert.

## Auftreten
- Zunächst genau einmal pro Level bzw. Spielwelt, rund 20 Sekunden aktive Level-Spielzeit nach dem Red Turbo Loop (Richtwert: bei 00:40, da der Looping bei 00:20 erscheint).
- Pausierte Spielzeit und Map-Übergänge zählen nicht mit. Erscheinen allein startet keine Animation.

## Design
- Eigenständige schwarze Sprungschanze, doppelt so hoch wie die bisher im Spiel konzipierte reguläre Schanze.
- Leuchtende Ränder und Vorwärtspfeile; passend zur bestehenden 3D-Cartoon-Optik. Leuchtfarbe bleibt offen.

## Ablauf
- Sammy fährt mit seinem Jet-Ski auf die Schanze und hebt ab.
- Eine eigenständige automatische Animation übernimmt bei tatsächlicher Einfahrt die Steuerung analog zum Red Turbo Loop. Keine aktiven Spielereingaben erforderlich.
- Sammy geht mit dem Jet-Ski in einen Sturzflug über, stößt mit ihm in die Wasseroberfläche ein und gelangt in eine Art Unterwassertunnel.
- Der Konzeptablauf endet vorerst beim Erreichen des Tunnels. Tunnelgestaltung, weiterer Verlauf und Rückkehr ins Spielfeld bleiben offen.

## Spielzeit, Steuerung und Fairness
- Analog zum Red Turbo Loop pausiert der Spielzeit-Timer exakt ab Übernahme der Steuerung; Animation und Bewegung laufen weiter.
- Spielzeit und Spielersteuerung werden erst bei sicherer Rückkehr ins reguläre Spielfeld gemeinsam freigegeben. Der genaue Rückkehrpunkt ist noch nicht definiert.
- Kein Schaden während der automatischen Sequenz und kein unvermeidbarer Treffer bei Rückgabe der Steuerung; sicherer Rückkehrbereich und ausreichende Reaktionszeit analog zum Looping.
- Keine zusätzliche Belohnung oder Sprechblase festgelegt.

Nur Konzeptdokumentation; keine Änderungen am Spielcode.
