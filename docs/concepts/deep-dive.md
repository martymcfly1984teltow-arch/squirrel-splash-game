# Squirrel Splash – Special 02: Deep Dive

## Freigabe vom 19. Dezember 2026 – verbindlich

- 40 Sekunden aktive Bewegung und Sammeln im Deep Dive, ohne Abtauch- und Auftauchsequenz und ohne die 4 Sekunden geschützte Einführung. Der reguläre Haupttimer bleibt während des gesamten Specials angehalten.
- Erfolg: bis zum Ablauf der aktiven 40 Sekunden mindestens ein temporäres Leben behalten (auch bei Eintritt mit nur 1 oder 2 Leben). Bei Verlust aller temporären Leben endet der Strudel sofort erfolglos. Rückkehr in beiden Fällen mit exakt dem beim Eintritt vorhandenen Haupt-Lebensstand.
- Genau 15 goldene Bonuseicheln bei Erfolg, einschließlich Anrechnung auf das Gold-Story-Sammelziel und regulärer Punktwertung; bei Misserfolg kein Abschlussbonus. Gesammelte Eicheln bleiben erhalten. Versuch und Erfolg werden bei Abschluss bzw. Abbruch getrennt verbucht.
- Alle übrigen Punkte der gemeinsamen Übersicht sind zur Optimierung, Implementierung und Dokumentation freigegeben. Technische Startwerte bleiben Spieltestwerte.


Status: Konzeptentwurf, noch nicht implementiert.

## Auftreten
- Genau einmal pro Level bzw. Spielwelt, rund 20 Sekunden aktive Level-Spielzeit nach dem Red Turbo Loop (Richtwert 00:40).
- Pausierte Spielzeit und Map-Übergänge zählen nicht mit. Erscheinen allein startet keine Animation.

## Design und Einfahrt
- Schwarze Schanze, doppelt so hoch wie die reguläre Schanze, mit kräftig rot bis dunkelrot leuchtenden Rändern und Vorwärtspfeilen.
- Bei tatsächlicher Einfahrt übernimmt eine eigenständige Animation die Steuerung analog zum Red Turbo Loop. Sammy hebt mit seinem Jet-Ski ab und stößt im Sturzflug in die Wasseroberfläche ein.
- Statt eines Unterwassertunnels gelangt Sammy in einen großzügigen kreisförmigen Wasserstrudel mit seitlichen Blubberblasen, passend zur 3D-Cartoon-Optik.

## Sprechblase beim Eintauchen (verbindlich)
- Während der kurzen automatischen Zwischensequenz, sobald Sammy senkrecht in den Wasserstrudel eindringt, erscheint bei ihm eine kleine, auf dem Smartphone gut lesbare Sprechblase mit dem exakten Wortlaut „Luft“ (ohne zusätzliche Zeichen). Sie gehört zur Eintauchphase vor der aktiven Steuerung. Anzeigedauer zunächst ca. eine Sekunde; danach blendet die Sprechblase wieder aus. Die viersekündige Einleitungsphase bleibt unverändert.

## Einleitungsanimation und Strudelbewegung (verbindlich)
- Nach dem Eintauchen und Erreichen des Strudels eine vier Sekunden lange, fließende Einleitungsphase vor Beginn der aktiven Deep-Dive-Spielzeit und Freigabe der Vier-Richtungs-Steuerung vorsehen. Diese vier Sekunden kommen zur Absprung-/Sturzfluganimation hinzu; der Hauptspiel-Timer bleibt pausiert.
- Erste Objekte der anschließenden regulären Objektfolge dürfen bereits während der Einleitung sichtbar werden und sich aus der Mitte heraus bewegen, damit der Spieler die ersten Passagen früh erkennt. Keine wirksamen Schadenskollisionen vor Steuerungsfreigabe; auch danach ausreichende Reaktionszeit sicherstellen.
- Nach vier Sekunden nahtlos in den aktiven Modus übergehen, ohne abrupten Objekt- oder Kamerasprung. Ein etwaiger eigener Deep-Dive-Timer beginnt erst dann; Gesamtdauer bleibt offen.
- Der äußere Rand des Wasserstrudels erhält eine kontinuierliche, langsame kreisförmige Wasserbewegung mit sanften Übergängen und seitlichen Blubberblasen. Die Wirkung soll ruhig, hypnotisch und atmosphärisch sein, nicht hektisch. Keine abrupten Rotationswechsel, kein störendes Flackern; Sammy, Kamera und relevante Objekte bleiben gut erkennbar. Exakte Rotationsgeschwindigkeit und Richtung später visuell abstimmen.

## Aktiver Strudel-Modus
- Verbindlich dieselbe Engine, dasselbe Sammy-/Jet-Ski-Modell, dieselbe Rückansicht wie im freien Spiel: Sammy und sein Schwanz bleiben von hinten sichtbar, keine Draufsicht und kein neues Modell. Bestehende Objektmodelle und Kollisionslogik möglichst unverändert wiederverwenden; Feuerquallen sind die neue Ausnahme.
- Panik-Modus als alternative Anordnung und Bewegungsroutine der bekannten Rallye-Objekte, nicht als neues Spielsystem.
- Sammy wird zunächst genau in der Mitte des Smartphone-Spielfelds positioniert. Nach der Einleitungsanimation übernimmt der Spieler die Steuerung im Strudel.
- Vier direkte Touch-Richtungen: oben, unten, links, rechts, analog zur bisherigen Links-/Rechts-Steuerung im freien Spiel, erweitert um oben/unten. Bewegung bleibt innerhalb des Kreisstrudels.
- Objekte entspringen sichtbar aus dem Strudelzentrum und bewegen sich in radialen Passagen in Richtung des Spielers bzw. Außenrings, mit variierenden Abständen zur Mitte und zum Seitenrand. Sammy bewegt sich im Inner Circle in vier Richtungen, um passende Passagen zu erreichen. Keine statische Anordnung am Rand.
- Uhrzeiger-Logik als Orientierung: 12 Uhr oben, 3 Uhr rechts, 6 Uhr unten, 9 Uhr links. Zeitlich gestaffelte Objektserien statt isolierter statischer Objekte; z. B. mehrere Eicheln auf 12 Uhr, gefolgt von roter Feuerqualle, Eicheln auf 6 oder 9 Uhr als Ausweichoption, einzelne Eichel auf 3 Uhr gefolgt von TNT oder drei Eicheln gefolgt von einem frontal herannahenden Hai. Beispiele sind keine festen Spawnmuster. Gefahren müssen früh erkennbar sein und faire Ausweichmöglichkeiten bieten.
- Gute Objekte (Eicheln, gegebenenfalls Münzen gemäß bestehendem Sammelsystem) einsammeln; TNT, Haien und Feuerquallen ausweichen.
- Feuerquallen sind eine neue, optisch als Feuerquallen erkennbare Gegnerart ausschließlich für Deep Dive. Sie kommen in allen vier Maps vor. Zusätzlich erscheint jeweils der zur Map passende Hai, seltener als im normalen Spiel; TNT vereinzelt.
- Beginn jeder aktiven Sequenz bewusst sanft, mit vielen Sammelobjekten und wenigen Haien und Quallen.

## Everglades – mapspezifische Gegnerverteilung (verbindlich)
- In der Everglades-Map gilt modusübergreifend (freies Spiel, Story-Modus und Deep Dive) für die Gruppe Alligatoren/Haie ein Spawn-Verhältnis von 80 % Alligatoren zu 20 % Haien. Alligatoren ersetzen entsprechend den überwiegenden Teil der bisherigen Hai-Spawns.
- Feuerquallen im Deep Dive, TNT und Sammelobjekte bleiben von diesem Verhältnis unberührt. Die Gesamtgegnerhäufigkeit und bisherige Fairness- und Schwierigkeitsregeln bleiben bestehen.
- Verhältnis als langfristige Spawn-Verteilung verstehen, nicht als Zwang zu exakt fünf Gegnern pro Sequenz.

## Schwierigkeitsentwicklung
- Map 1 besonders einsteigerfreundlich: deutlich mehr gute Objekte als Gefahren.
- Über die vier Maps moderat steigern. Vorläufiger Richtwert: rund 15 % relative Steigerung je Map gegenüber der vorherigen (Interpretation zur späteren Bestätigung; keine verbindlichen Spawnquoten).
- Schwierigkeit über Gegnerhäufigkeit, Objektverhältnis und gegebenenfalls Bewegungstempo abstimmen; keine unnötig schweren oder unvermeidbaren Situationen. Spielspaß hat Vorrang.

## Spielzeit, Steuerung und Fairness
- Regulärer Spielzeit-Timer pausiert ab automatischer Einfahrt und bleibt auch während des aktiv gesteuerten Deep-Dive-Minispiels pausiert. Keine globale Spielpause.
- Während der Einleitungsanimation kein Schaden. Gegner erst fair nach Freigabe der Strudel-Steuerung und mit ausreichender Reaktionszeit wirksam werden lassen.
- Bei späterer sicherer Rückkehr ins reguläre Spielfeld werden normale Steuerung und reguläre Spielzeit gemeinsam wieder freigegeben. Fairness-Regel analog zum Looping.
- Der reguläre Timer bleibt während des aktiven Strudel-Modus pausiert. Der Strudel selbst läuft aktiv weiter.
- Beim Eintritt wird der aktuelle Lebensstand des Hauptspiels (1, 2 oder 3 Leben) gespeichert und als temporärer Lebensvorrat für den Deep Dive übernommen. Jede wirksame Kollision mit Feuerqualle, Hai oder TNT zieht ein temporäres Leben gemäß bestehender Kollisionslogik ab. Beispiel: drei Leben beim Eintritt, drei wirksame Treffer führen zur vorzeitigen Beendigung des Deep Dive.
- Bei einem letzten verfügbaren Leben und einer wirksamen Kollision wird der Deep Dive sofort abgebrochen. Sammy wird aus dem Strudel ausgespuckt, taucht in einer automatischen Sequenz wieder auf und landet sicher auf der Wasseroberfläche analog zum Red Turbo Loop. Danach normale Steuerung und regulären Timer gemeinsam fortsetzen. Kein Game Over innerhalb des Strudels. Bei Rückkehr wird exakt der beim Eintritt gespeicherte Lebensstand des Hauptspiels wiederhergestellt, unabhängig von den im Deep Dive verlorenen Leben. Dies gilt auch bei regulärem Abschluss. Eintritt mit 3/2/1 Leben bedeutet Rückkehr mit 3/2/1 Leben; keine Heilung über den Eintrittswert. Der temporäre Lebensvorrat wird verworfen.
- Dauer und Erfolgsbedingung: siehe verbindliche Freigabe oben. Objektquoten und Sammelwerte werden im Spieltest überprüft.

Nur Konzeptdokumentation; keine Änderungen am Spielcode.

