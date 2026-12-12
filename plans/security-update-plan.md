# Security-Update-Plan

Stand: 15.11.2026

## Ziel und Grundlage

Die Findings F01–F11 aus dem [Security-Review vom 12.11.2026](../apps/workspace/deleteable/review-2026-11-12-security.md) schrittweise beheben, ohne erlaubte Workspace- und Portal-Abläufe unbeabsichtigt einzuschränken. Betroffen sind je nach Finding auch die Web-App und geteilte Pakete.

Dieser Plan basiert auf dem Bericht und der anschließenden Risikoeinschätzung, nicht auf einer erneuten Prüfung des aktuellen Codes. Vor jeder Umsetzung den aktuellen Stand prüfen. Insbesondere Advisory-Angaben, Versionsziele und Produktionskonfiguration aus dem Bericht gelten nicht als erneut bestätigt.

Regressionsrisiko bezeichnet das Risiko einer unbeabsichtigten Verhaltensänderung beim Fix; es ist von der Sicherheitspriorität zu unterscheiden. Prozentangaben sind ohne Messgrundlage nicht sinnvoll.

## Vorgehen und Reihenfolge

1. **Sichere Prüfbedingungen herstellen (F05).** Lokale Entwicklungs-, Test- und Produktionskonfiguration eindeutig trennen, bevor Builds oder E2E-Läufe gestartet werden.
2. **Abhängigkeiten prüfen und aktualisieren (F01, F02).** Aktuelle Advisories verifizieren und Updates in getrennten, prüfbaren Schritten durchführen.
3. **Berechtigungen korrigieren (F03).** Erlaubte Projektabläufe vorab festhalten und gegen unbeabsichtigten Rechteverlust absichern.
4. **Browser- und API-Schutz ergänzen (F04, F06).** Einfache Header, CSP und Herkunftsprüfung jeweils separat umsetzen. CSP zunächst im Report-Only-Modus beobachten.
5. **Eingaben und lokale Daten härten (F07, F10).** Bestandsdaten und Entwurfsverhalten berücksichtigen.
6. **Einladungen, Dateiprüfung und Hosting verbessern (F08, F09, F11).** Produktentscheidungen vor Änderungen an Zugangs- oder Downloadabläufen konkretisieren.

Jeder Schritt erhält einen klar abgegrenzten Branch bzw. PR. Keine gemeinsame Änderung von Dependency-Versionen, Berechtigungslogik und Schutzmechanismen in einem großen Paket. Bestehende lokale Änderungen erhalten; keine Produktionsdaten für Tests verändern.

## Maßnahmen pro Finding

### F01 · Next.js aktualisieren · Regressionsrisiko mittel

- [ ] Aktuelle installierte Versionen und relevante Advisories prüfen; unterstützte, korrigierte Zielversion anhand offizieller Quellen bestimmen. Versionsangaben des Reviews nicht ungeprüft übernehmen.
- [ ] Next.js in beiden Apps und gegebenenfalls zentralen Vorgaben konsistent aktualisieren; Lockfile und zugehörige Framework-Abhängigkeiten berücksichtigen.
- [ ] Anmeldung, geschützte Navigation, Rendering und Bildoptimierung in beiden Apps prüfen; vollständige Qualitäts-Gates ausführen und Audit wiederholen.
- [ ] Hydration-Abweichung bei `useId` mitbeheben (F01 aus dem [Mobile-Web-Review vom 10.12.2026](../apps/workspace/deleteable/review-2026-12-10-mobile-web-review.md)): Next 16.1.6 bringt React `19.3.0-canary-f93b9fd4-20251217` mit. Spielt React eine nachgeladene Client-Komponente beim Hydrieren erneut ab (Replay), verwirft `resetWorkInProgress` das Flag `Forked`; alle `useId`-IDs darunter weichen dann zwischen Server und Client ab. Behoben mit React PR #35518 (16.01.2026), enthalten ab Next 16.2. Geprüft: Next 16.5.1 bringt React `19.3.0-canary-89d7b2b4-20261123` mit, dort lautet die Maske in `resetWorkInProgress` `1206910978` statt `132120578` und behält das Flag.
- [ ] `apps/web/e2e/mobile-navigation.e2e.ts` um eine Prüfung der Konsolenfehler ergänzen, die bei Meldungen mit „hydrat“ fehlschlägt.
- **Akzeptanz:** Beide Apps bauen und ihre Kernabläufe funktionieren; relevante verbleibende Auditmeldungen sind nachvollziehbar bewertet. `mobile-navigation.e2e.ts` läuft mit der Konsolenprüfung grün.
- **Rückfall:** Abgegrenzten Update-Commit zurücknehmen, falls erforderlich. Eine Rückkehr zu einer verwundbaren Version ist nur eine zeitlich begrenzte Betriebsmaßnahme und erfordert eine dokumentierte Schutzmaßnahme.

### F02 · Weitere Dependencies · Regressionsrisiko mittel

- [ ] Aktuelle Meldungen und tatsächliche Abhängigkeitspfade für `sharp`, `zod`, Blob und Clerk prüfen.
- [ ] Updates einzeln oder nach eng zusammengehörigem Abhängigkeitspfad durchführen; keine ungezielten Major-Upgrades oder Overrides.
- [ ] Bild-Upload und Vorschaubilder, Formularvalidierung einschließlich Fehlerfällen, Blob-Zugriff und Anmeldung fokussiert prüfen.
- **Akzeptanz:** Gültige Eingaben und unterstützte Dateien funktionieren weiter; ungültige Eingaben liefern kontrollierte Fehler. Audit nach Updates dokumentiert.
- **Rückfall:** Betroffenes Dependency-Update einschließlich Lockfile separat zurücknehmen; verbleibendes Sicherheitsrisiko festhalten.

### F03 · Projektberechtigungen · Regressionsrisiko mittel bis hoch

- [ ] Rollen- und Scope-Matrix festhalten: globale Rolle, Kundenbindung, reine Projektbindung und gemischte Rolle am Projekt.
- [ ] Abhängigkeiten erlaubter Projektseiten von Kundenstammdaten, Navigation und kundenweiten Abfragen prüfen. Bestehende Projektbindungen bei Bedarf ausschließlich lesend inventarisieren.
- [ ] Bei der Actor-Auflösung nur Rechte übernehmen, die laut Katalog für den gebundenen Scope zulässig sind.
- [ ] Projektbindungen ohne ein einziges projektfähiges Recht serverseitig ablehnen; gemischte Rollen mit zulässigen Projektrechten weiterhin korrekt behandeln.
- [ ] Positiv- und Negativtests ergänzen: Projektarbeit bleibt möglich; kundenweite Daten und Entscheidungen bleiben ohne Kundenrecht gesperrt; andere Projekte und Kunden bleiben isoliert.
- **Akzeptanz:** Beabsichtigter Rechteentzug ist dokumentiert, ohne erlaubte Projektabläufe zu beschädigen. Owner- und Kundenrollen funktionieren unverändert gemäß Berechtigungsmatrix.
- **Rückfall:** Bevorzugt gezielter Folgefix. Bei notwendigem Rollback betroffene Projektbindungen kontrolliert einschränken, damit die bekannte Rechteausweitung nicht ungeschützt zurückkehrt.

### F04 · Schutz-Header und CSP · Risiko niedrig bis hoch

- [ ] Einfache Schutz-Header separat ergänzen; gewünschte Einbettungen und Dateiansichten vorher prüfen.
- [ ] CSP-Konfiguration mit der tatsächlich installierten Clerk-/Next-Version anhand offizieller Dokumentation abstimmen.
- [ ] CSP zunächst als Report-Only ausrollen. Falls Reports gesammelt werden, keine Secrets oder unnötigen personenbezogenen Daten erfassen.
- [ ] Anmeldung, Portal, Skripte, Bilder und Dateivorschauen mit der Policy prüfen; erst danach Erzwingung aktivieren.
- **Akzeptanz:** Header sind auf den vorgesehenen Antworten vorhanden; benötigte Ressourcen und Abläufe funktionieren bei erzwungener CSP.
- **Rückfall:** CSP gezielt auf Report-Only zurückstellen. Unabhängige funktionierende Schutz-Header beibehalten.
- **Risikotrennung:** Einfache Header niedrig; strikte CSP mittel bis hoch, da sie Ressourcen und Auth-Abläufe blockieren kann.

### F05 · Umgebungstrennung · Regressionsrisiko mittel

- [ ] Ladewege für Dev, Preview, Build, Start, E2E und Produktionsmigrationen erfassen, ohne Secret-Werte auszugeben.
- [ ] Produktionswerte aus automatisch lokal geladenen Dateien lösen; expliziten Konfigurationsweg für Produktionsmigrationen erhalten und dokumentieren.
- [ ] Automatischen Fallback von Entwicklung auf Preview-/Produktionswerte beseitigen.
- [ ] E2E-Datenbank und Blob-Store explizit konfigurieren; vor Schreibzugriffen beide gegen zulässige Entwicklungsziele prüfen. Fehlende Konfiguration muss den Lauf stoppen.
- [ ] Neue Variablen in `.env.example` dokumentieren; betroffene Deployment-Einstellungen abgleichen.
- **Akzeptanz:** Lokale Tests, Builds und Starts greifen nicht unbeabsichtigt auf Produktionsressourcen zu. Entwicklungs-Uploads und gezielte Migrationsbefehle bleiben funktionsfähig.
- **Rückfall:** Fehlende Konfiguration gezielt korrigieren; keinen stillen Produktionsfallback wieder einführen.

### F06 · Herkunft und Content-Type · Regressionsrisiko mittel bis hoch

- [ ] Alle betroffenen Gates und Aufrufer inventarisieren: Browser, Tests, Preview-Domains und gegebenenfalls legitime Nicht-Browser-Clients.
- [ ] Gemeinsame Herkunftsprüfung für schreibende Methoden entwerfen; Verhalten bei fehlenden oder widersprüchlichen Headern ausdrücklich festlegen. Keine pauschale Freigabe aller Subdomains.
- [ ] `application/json` gezielt im JSON-Reader verlangen; unterstützte Parameter wie `charset` berücksichtigen. Multipart- und andere legitime Formate nicht durch eine globale JSON-Pflicht sperren.
- [ ] Tests für erlaubte gleiche Herkunft, fremde Herkunft, Schwester-Domain, fehlende Header und falschen Content-Type ergänzen.
- [ ] Reale Speicher-, Upload- und Portalabläufe zusätzlich im Browser prüfen.
- **Akzeptanz:** Fremd ausgelöste Schreibanfragen werden abgelehnt; erlaubte Clients funktionieren; Ablehnungen sind kontrolliert und ohne sensible Logs nachvollziehbar.
- **Rückfall:** Fehlklassifizierte legitime Aufrufer gezielt korrigieren. Eine vollständige Deaktivierung würde die bekannte Schutzlücke wieder öffnen.

### F07 · HTTP(S)-Links · Regressionsrisiko niedrig

- [ ] HTTP(S)-Validierung in öffentlichem Formular und internen Lead-Schemas angleichen; Linkdarstellung zusätzlich absichern.
- [ ] Verhalten für URLs ohne Protokoll konsistent festlegen und vorhandene Normalisierung berücksichtigen.
- [ ] Gültige URLs, gefährliche Schemas und bestehende ungewöhnliche Werte prüfen; keine Bestandsdaten stillschweigend überschreiben.
- **Akzeptanz:** Gültige Webadressen bleiben nutzbar, unsichere Schemas werden weder angenommen noch als ausführbare Links dargestellt.
- **Rückfall:** Kompatibilitätsprobleme in Normalisierung oder Fehlermeldungen beheben; sichere Linkdarstellung beibehalten.

### F08 · Einladungen · Risiko niedrig bis mittel

- [ ] Zunächst Einlöser im Portal-Zugang nachvollziehbar anzeigen und eine geeignete interne Benachrichtigung vorsehen; deren Fehler darf eine erfolgreiche Einlösung nicht inkonsistent machen.
- [ ] Für sensible Rollen konkret entscheiden, ob kürzere Gültigkeit oder zusätzliche Teamfreigabe erforderlich ist. Dies ist eine Änderung des Zugangsprozesses, keine rein technische Härtung.
- [ ] Einlösen, Ablauf, Widerruf, wiederholtes Einlösen und gegebenenfalls Freigabestatus prüfen.
- **Akzeptanz:** Zugangsstatus ist eindeutig; berechtigte Kunden bleiben nicht unbeabsichtigt ausgesperrt.
- **Rückfall:** Anzeige/Benachrichtigung separat zurücknehmen können; bei Workflow-Änderungen einen Umgang mit bereits wartenden Einladungen festlegen.
- **Risikotrennung:** Anzeige/Benachrichtigung niedrig; kürzere Gültigkeit oder Freigabepflicht mittel.

### F09 · Dateiprüfung · Risiko niedrig bis hoch

- [ ] Ungescannte Dateien zunächst sichtbar und in allen unterstützten Sprachen kennzeichnen.
- [ ] Vor Scanner-Anbindung festlegen: synchroner/asynchroner Ablauf, Zugriff während des Scans, Quarantäne, Timeouts, Wiederholungen, Fehlalarme und bestehende Dateien.
- [ ] Datenschutz und Datenfluss eines externen Scanners prüfen; Fehler dürfen nicht als erfolgreicher Scan gelten.
- [ ] Saubere Datei, ungefährlicher standardisierter Testfund, Scanner-Ausfall und wiederholte Verarbeitung testen.
- **Akzeptanz:** Scanstatus ist verlässlich; Fehlerfälle haben ein definiertes Verhalten und werden beobachtbar, ohne sensible Dateiinhalte zu protokollieren.
- **Rückfall:** Scanner-Anbindung kontrolliert deaktivieren können; Dateien korrekt als ungescannt behandeln. Ein blockierender Downloadschutz darf nicht stillschweigend entfallen.
- **Risikotrennung:** Kennzeichnung niedrig; blockierende Scanner-Integration mittel bis hoch.

### F10 · Kleinere Härtungen · Regressionsrisiko niedrig bis mittel

- [ ] Zugangsdaten-Adressfeld: tatsächlichen Bedarf für Freitext und Bestandswerte prüfen, bevor HTTP(S) verpflichtend wird. Leere optionale Felder weiterhin korrekt behandeln.
- [ ] Tote Env-Variablen erst nach Prüfung sämtlicher relevanter Verbraucher entfernen; Dokumentation und Deployment-Konfiguration abgleichen.
- [ ] Wartende Chatnachrichten beim Abmelden gezielt löschen; keine fremden LocalStorage-Einträge entfernen. Kontowechsel, erneute Anmeldung und mehrere Tabs berücksichtigen.
- **Akzeptanz:** Keine Nachrichtenreste werden einem anderen angemeldeten Nutzer zugänglich; bewusst verworfene Entwürfe und strengere Adressregeln sind fachlich geklärt.
- **Rückfall:** Teiländerungen einzeln zurücknehmen können; unsichere Linkschemata weiterhin blockieren.

### F11 · Funktionsregion · Regressionsrisiko niedrig

- [ ] Aktuelle Vercel-Konfiguration und mehrere repräsentative dynamische Routen prüfen; eine einzelne gemessene Seite belegt nicht die gesamte App.
- [ ] Ausführung in Frankfurt konfigurieren, soweit vom Hosting unterstützt; regionale Abhängigkeiten und Zugriffsbeschränkungen prüfen.
- [ ] Nach Deployment Region, Anmeldung, Datenbank- und Blob-Zugriff sowie Antwortzeiten prüfen; Betriebsdokumentation aktualisieren.
- **Akzeptanz:** Die vorgesehenen Funktionen laufen in der konfigurierten Region; Kernabläufe bleiben verfügbar. Daraus keine pauschale Aussage über alle Datenverarbeitungsorte ableiten.
- **Rückfall:** Vorherige Region wiederherstellen, falls für die Verfügbarkeit erforderlich; Abweichung und nächsten Korrekturschritt dokumentieren.

## Qualitäts-Gates und Abschluss

- Vor Codeänderungen gelten die jeweils nächstgelegenen `AGENTS.md`/`CLAUDE.md`. UI- und Copy-Änderungen folgen den vorgeschriebenen Skills und werden in allen unterstützten Sprachen gepflegt.
- Nach Codeänderungen `pnpm lint`; fokussierte Tests für den betroffenen Ablauf zuerst. Neue Logik erhält risikogerechte Tests, kritische Flows E2E-Abdeckung.
- Vor PR/Merge: `pnpm -r lint`, `pnpm -r typecheck`, `pnpm -r test` und Build der betroffenen Apps (`pnpm --filter @invessiv/workspace build`, gegebenenfalls `pnpm --filter @invessiv/web build`). Voraussetzung ist die sichere Umgebungstrennung aus F05.
- Bei betroffener Web-App die vorgeschriebenen Conversion- und A11y-Smokes durchführen; geänderte interne Oberflächen ebenfalls auf Tastaturbedienung und verständliche Fehlerzustände prüfen.
- Jeder PR dokumentiert Was/Warum, Testnachweise, verbleibende Risiken, Rückfallweg und Security-/Privacy-Auswirkungen; bei UI-Änderungen Screenshots ergänzen. Mindestens ein Review vor Merge.
- Abschließend Findings mit Commit/PR, Nachweis und Status versehen. Bewusst verschobene Maßnahmen erhalten Begründung, Risiko und nächsten Schritt. Keine offenen Findings allein aufgrund eines erfolgreichen Builds als erledigt markieren.

## Noch zu klärende Entscheidungen

- Welche Projektrollen und bestehenden Bindungen müssen bei F03 erhalten bleiben?
- Welche Preview-Herkünfte und Nicht-Browser-Clients benötigen bei F06 Unterstützung?
- Soll F08 nur Transparenz schaffen oder den Einladungsprozess zusätzlich einschränken?
- Welche Scan- und Quarantänepolitik gilt für F09, einschließlich bestehender Dateien und Scanner-Ausfällen?
- Ist das Adressfeld aus F10 fachlich ausschließlich eine Webadresse, und dürfen ungesendete Nachrichten beim Logout verworfen werden?

Dieser Plan setzt keine Code-, Secret-, Datenbank- oder Deployment-Änderungen um.
