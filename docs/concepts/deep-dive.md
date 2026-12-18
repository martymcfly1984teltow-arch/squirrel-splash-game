# Squirrel Splash – Special 02: Deep Dive

Status: Konzeptentwurf, noch nicht implementiert.

## Auftreten
- Genau einmal pro Level bzw. Spielwelt, rund 20 Sekunden aktive Level-Spielzeit nach dem Red Turbo Loop (Richtwert 00:40).
- Pausierte Spielzeit und Map-Übergänge zählen nicht mit. Erscheinen allein startet keine Animation.

## Design und Einfahrt
- Schwarze Schanze, doppelt so hoch wie die reguläre Schanze, mit kräftig rot bis dunkelrot leuchtenden Rändern und Vorwärtspfeilen.
- Bei tatsächlicher Einfahrt übernimmt eine eigenständige Animation die Steuerung analog zum Red Turbo Loop. Sammy hebt mit seinem Jet-Ski ab und stößt im Sturzflug in die Wasseroberfläche ein.
- Statt eines Unterwassertunnels gelangt Sammy in einen großzügigen kreisförmigen Wasserstrudel mit seitlichen Blubberblasen, passend zur 3D-Cartoon-Optik.

## Aktiver Strudel-Modus
- Sammy wird zunächst genau in der Mitte des Smartphone-Spielfelds positioniert. Nach der Einleitungsanimation übernimmt der Spieler die Steuerung im Strudel.
- Vier direkte Touch-Richtungen: oben, unten, links, rechts, analog zur bisherigen Links-/Rechts-Steuerung im freien Spiel, erweitert um oben/unten. Bewegung bleibt innerhalb des Kreisstrudels.
- Objekte werden radial vom Zentrum in Richtung äußerer Ring verteilt, insbesondere oben, unten, links und rechts. Gegner bewegen sich auf Sammy zu. Konkrete Spawn- und Bewegungsbahnen sind im Prototyp abzustimmen, damit keine unvermeidbaren Treffer im Zentrum entstehen.
- Gute Objekte (Eicheln, gegebenenfalls Münzen gemäß bestehendem Sammelsystem) einsammeln; TNT, Haien und Feuerquallen ausweichen.
- Feuerquallen sind eine neue, optisch als Feuerquallen erkennbare Gegnerart ausschließlich für Deep Dive. Sie kommen in allen vier Maps vor. Zusätzlich erscheint jeweils der zur Map passende Hai, seltener als im normalen Spiel; TNT vereinzelt.
- Beginn jeder aktiven Sequenz bewusst sanft, mit vielen Sammelobjekten und wenigen Haien und Quallen.

## Schwierigkeitsentwicklung
- Map 1 besonders einsteigerfreundlich: deutlich mehr gute Objekte als Gefahren.
- Über die vier Maps moderat steigern. Vorläufiger Richtwert: rund 15 % relative Steigerung je Map gegenüber der vorherigen (Interpretation zur späteren Bestätigung; keine verbindlichen Spawnquoten).
- Schwierigkeit über Gegnerhäufigkeit, Objektverhältnis und gegebenenfalls Bewegungstempo abstimmen; keine unnötig schweren oder unvermeidbaren Situationen. Spielspaß hat Vorrang.

## Spielzeit, Steuerung und Fairness
- Regulärer Spielzeit-Timer pausiert ab automatischer Einfahrt und bleibt auch während des aktiv gesteuerten Deep-Dive-Minispiels pausiert. Keine globale Spielpause.
- Während der Einleitungsanimation kein Schaden. Gegner erst fair nach Freigabe der Strudel-Steuerung und mit ausreichender Reaktionszeit wirksam werden lassen.
- Bei späterer sicherer Rückkehr ins reguläre Spielfeld werden normale Steuerung und reguläre Spielzeit gemeinsam wieder freigegeben. Fairness-Regel analog zum Looping.
- Dauer bzw. eigener Timer des aktiven Deep Dive, Abschlussbedingung, Rückkehranimation, genaue Objektquoten, Schadensregeln und Sammelwerte bleiben offen. Keine Sprechblase festgelegt.

Nur Konzeptdokumentation; keine Änderungen am Spielcode.
