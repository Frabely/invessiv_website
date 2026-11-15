# Security-Review Workspace — Kundendaten (12.11.2026)

**Umfang:** `apps/workspace` (Proxy, Gates, alle 132 API-Routen, Seiten, Server-Handler für Workspace und Portal)
sowie die beteiligten Teile von `packages/db`, `packages/storage`, `packages/common` und die lokale
Umgebungskonfiguration. Fragestellung: Wege, über die Kundendaten manipuliert oder offengelegt werden können.
Architektur-, Stil- und Wartbarkeitsfragen waren nicht Thema.

**Stand:** Branch `security` (von `master`), Commit `b3822701`, keine lokalen Codeänderungen.

**Art:** Review ohne Codeänderung. Datenbankzugriff ausschließlich lesend und ausschließlich auf die Dev-DB
(Details unter „Prüfungen und Ergebnisse“).

## Gesamturteil

Die Zugriffskontrolle im Anwendungscode ist durchgehend sorgfältig gebaut. Einen direkten Weg, als Kunde A Daten
von Kunde B zu lesen oder zu ändern, habe ich nicht gefunden, weder im Portal noch im internen Bereich.

Das größte Risiko liegt außerhalb des eigenen Codes: Das eingesetzte Next.js 16.1.6 hat laut `pnpm audit` vier
kritische und viele hohe bekannte Lücken (F01). Daneben gibt es ein Loch im Rechtemodell für Projekt-Bindungen
(F03), fehlende Browser-Schutzmechanismen (F04, F06) und eine riskante Mischung von Produktions- und
Entwicklungsumgebung auf dem Entwicklungsrechner (F05).

## Abdeckung

**Vollständig gelesen**

- Einstieg und Gates: `src/proxy.ts`, `next.config.ts`, `src/lib/auth/**`, `src/lib/http/**`,
  `src/server/workspace/auth/**`, `src/server/portal/auth/**`, `src/server/portal/shared/**`.
- Portal: alle 37 Routen unter `src/app/api/portal/**`; Handler und Services für Einladung, Dateien, Chat,
  Zugangsdaten, Feedback (Entwurf, Anhängen, Lösen), Onboarding (Antwort, Anhängen, Lösen, Zugriff,
  Schreibwächter), Aufgaben, Rückzug von Leistungsanfragen, Zeitbuchungen.
- Geteilte Bausteine: `src/server/shared/files/**`, `packages/storage/src/**`, `packages/db/src/credentials/**`,
  `src/server/shared/services/credential/**`, `src/server/shared/services/message/**`.
- Workspace-Zugriffsverwaltung: Rollenvergabe, Rollenanlage und -änderung, Bindung an Kunde und Projekt.
- CRM: Kunden, Kontakte, Projekte, Aufgaben, Dateien, Zugangsdaten, Chat, Stunden, Leistungsanfragen,
  Portal-Zugänge (Einladen, Widerrufen, Vorschau-Bestätigung), Zugriffsdienste für Feedback und Onboarding.
- Leads und Outreach: Schemas, URL-Normalisierung, Import-Route, OpenAI-Anbindung.
- Datenmodell: Tabellen für Kunden, Kontakte, Personen, Portal-Mitgliedschaften, Einladungen, Dateien, Projekte,
  gebundene Rollen, Rollenrechte; Datenbank-Client und Env-Auflösung.
- Seiten: Gate-Aufruf jeder `page.tsx` und `layout.tsx`, Cockpit-Lader, vier Übersichtsseiten.

**Nur inventarisiert oder stichprobenartig geprüft** (Gate und Zugriffsdienst belegt, Rumpf nicht Zeile für Zeile)

- Übrige Portal-Handler: Feedback einreichen und abnehmen, Rückfrage beantworten, Gruppeneinträge, Leistungen
  bestätigen, Bogen absenden, Leistungsanfrage anlegen, Dashboard- und Stunden-Abfragen.
- Interne Handler für Feedbackrunden, Onboarding-Struktur, Fragebogen-Baukasten, Projektleistungen, ZIP-Export.
- Leads-CRUD und CSV-Parser, Dashboard-Kennzahlen, Owner-Flow, Mitgliedsstatus.
- Komponenten und Hooks: nur per Suche nach Senken (`href`, HTML-Einbettung, Browser-Speicher).
- Migrationen, Tests, `packages/ui`, `apps/web` (dort nur die Validierung des Kontaktformular-Felds `website`).

## Sicherheitsarchitektur und Zusammenspiel

- **Zwei Welten, sauber getrennt.** Portal und Workspace haben eigene Actor-Typen, eigene Gates und eigene
  Handler. Der Portal-Kunde kommt immer aus dem geprüften `PortalActor`, nie aus dem Request.
- **Rechte in der Abfrage.** Sichtbarkeit steht als Bedingung in der `WHERE`-Klausel, einmal je Bereich
  definiert. Fremde und geratene IDs antworten ununterscheidbar mit 404.
- **Datenbank als zweite Linie.** Zusammengesetzte Fremdschlüssel verhindern Verknüpfungen über Kundengrenzen;
  nicht delegierbare Rechte sind zusätzlich per `CHECK` gesperrt.
- **Fail closed.** Rechte werden bei jeder Anfrage neu aus der Datenbank gelesen; ein Datenbankfehler wird nie zu
  „erlaubt“.
- **Schwachpunkt.** Regeln, die nur im Rechtekatalog oder im Frontend stehen, setzt der Server nicht durch (F03).
  Browserseitige Schutzschichten (Header, Herkunftsprüfung) fehlen ganz (F04, F06).

## Findings

Priorität: P1 hohe Auswirkung auf Sicherheit oder Daten, P2 relevanter Mangel, P3 geringe Auswirkung.

### F01 · P1 · Next.js 16.1.6 hat laut Audit vier kritische bekannte Lücken

- **Fundstelle:** `apps/workspace/package.json:31`, `apps/web/package.json:31`, Root-`package.json:51`
  (`"next": "16.1.6"`, fest gepinnt).
- **Problem und Auswirkung:** `pnpm audit --prod` meldet für `next` 4 kritische, 14 hohe und 16 mittlere
  Advisories. Die kritischen sind laut Titel Codeausführung ohne Anmeldung: auf Windows-Servern
  (GHSA-p293-qw3h-jr36), in der Bildoptimierung mit AVIF (GHSA-2xp9-vwfh-vxw4) und SVG (GHSA-2464-fhr4-w9xw)
  und in `use cache` (GHSA-673q-mjm6-r5xr). Dazu kommen fünf Proxy-Umgehungen, mehrere SSRF-Meldungen und zwei
  zu vertauschten Antworten bei Anfragen mit Body. Ob das Vercel-Hosting einzelne davon abfängt, habe ich nicht
  geprüft. Der Windows-Fall betrifft den Entwicklungsrechner direkt, auf dem Next lokal läuft und
  Produktions-Secrets liegen (F05).
- **Einordnung für diese App:** `use cache` und Server Actions werden nicht verwendet. Eine Proxy-Umgehung
  allein öffnet keine Daten, weil jede Seite und jede API-Route ihr eigenes Gate hat.
- **Empfehlung:** `next` in allen drei `package.json` auf mindestens 16.4.1 heben, Qualitäts-Gates laufen lassen,
  danach `pnpm audit --prod` wiederholen.

### F02 · P2 · Weitere verwundbare Abhängigkeiten im Upload- und Validierungspfad

- **Fundstelle:** `apps/workspace/package.json:39` (`sharp` 0.34.5), `:40` (`zod` ^4.3.6),
  `packages/storage/package.json:15` (`@vercel/blob`, zieht `undici`), `@clerk/nextjs` (zieht `js-cookie`).
- **Problem und Auswirkung:** `sharp` unter 0.35.5 erbt Lücken aus libvips, libheif und librsvg;
  `file-thumbnail-service.ts` dekodiert damit Bilder, die Portal-Kunden hochladen. `zod` unter 4.6.6 kann beim
  Prüfen übergroßer Listen den Speicher erschöpfen; es prüft jeden Request. `undici` unter 6.29.1 hat unter
  anderem eine Meldung zur TLS-Zertifikatsprüfung.
- **Empfehlung:** `sharp` auf mindestens 0.35.5, `zod` auf mindestens 4.6.6, `@vercel/blob` und `@clerk/nextjs`
  aktualisieren. Die übrigen Meldungen (`postcss`, `nanoid`, `browserslist`, `esbuild`) betreffen Build-Werkzeuge.

### F03 · P2 · „Nur am Kunden bindbar“ wird serverseitig nicht durchgesetzt

- **Fundstelle:** `src/server/workspace/auth/services/workspace-actor/workspace-actor-mapping-service.ts:49`
  (`mapRowsToResolution`), `src/server/workspace/access/services/access-scope-assignment-service.ts` (`validate`),
  `src/server/workspace/shared/services/crm-access-condition.ts:20`, Katalog:
  `packages/common/src/constants/auth/permission-definitions.ts` (`assignableScopeTypes`).
- **Problem und Auswirkung:** Der Katalog erlaubt `customers.read`, `service_requests.*` und andere Rechte nur am
  Kunden. Geprüft wird das allein im Frontend (`use-access-scope-tree.ts:117`), und dort werden gemischte Rollen
  am Projekt ausdrücklich angeboten. Der Server übernimmt alle Rechte der Rolle in die Projekt-Bindung. Abfragen
  ohne Projektspalte werten das dann kundenweit aus: Ein Mitglied mit reiner Projekt-Bindung liest über
  `GET /api/workspace/crm/customers/[id]` die vollen Stammdaten samt Ansprechpartnern und kann alle
  Leistungsanfragen des Kunden lesen und entscheiden. Das widerspricht der Planentscheidung „eine Projektbindung
  öffnet keine kundenweiten Daten“ (`plans/crm/00-entscheidungen.md:69`).
- **Nachweis:** Gegen die Dev-DB bestätigt (siehe Prüfungen). Chat, Stunden-Kontingent, Portal-Zugänge und
  Kundenänderung sind nicht betroffen, weil diese Handler zusätzlich `canOn` am Kunden prüfen.
- **Einordnung:** Kein Angriff von außen; Auslöser ist ein Owner, der eine gemischte Rolle an ein Projekt
  bindet. In der Dev-DB gibt es derzeit keine bindbare Rolle; für Produktion siehe offene Fragen.
- **Empfehlung:** In `mapRowsToResolution` bei Projekt-Zeilen nur Rechte übernehmen, deren `assignableScopeTypes`
  das Projekt enthält. Zusätzlich in `validate` eine Projekt-Bindung ablehnen, wenn die Rolle kein am Projekt
  bindbares Recht hat, und beide Fälle testen.

### F04 · P2 · Keine Schutz-Header im Browser

- **Fundstelle:** `next.config.ts` (keine `headers()`), `src/proxy.ts`; es gibt keine `vercel.json`.
- **Problem und Auswirkung:** Es fehlen `Content-Security-Policy`, Einbettungsschutz (`frame-ancestors` bzw.
  `X-Frame-Options`), `Referrer-Policy` und `Permissions-Policy`; `nosniff` setzen nur die Datei-Routen. Die
  Anmeldeseite in Produktion liefert davon nur `Strict-Transport-Security`. Workspace und Portal lassen sich
  damit in fremde Seiten einbetten (Clickjacking auf Freigeben, Löschen, Aufdecken), und es gibt keine zweite
  Linie, falls eine XSS-Stelle entsteht (siehe F07).
- **Empfehlung:** In `next.config.ts` für alle Pfade `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin` und eine `Permissions-Policy` setzen. Die CSP über
  `clerkMiddleware(handler, { contentSecurityPolicy: { strict: true } })` mit `<ClerkProvider dynamic>`
  einführen und zuerst im Report-Only-Modus gegen Dateivorschau und Vorschaubilder testen.

### F05 · P2 · Lokaler Produktionsmodus mischt Entwicklungs- und Produktionsumgebung

- **Fundstelle:** `apps/workspace/.env.production.local`, `playwright.config.ts:33`,
  `playwright.portal.config.ts:23`, `e2e/run-portal-e2e.mjs:55`, `packages/db/src/core/env.ts:7`
  (`loadLocalEnvFiles`).
- **Problem und Auswirkung:** `next start` und `next build` laden automatisch `.env.production.local`. Die Datei
  enthält die Produktions-Datenbank-URL und als einzige ein Blob-Schreib-Token; das Token gehört zum dort
  eingetragenen Store, der ein anderer ist als der Dev/Preview-Store. Beide Playwright-Konfigurationen starten
  `next start` und überschreiben nur Datenbank und Clerk. E2E-Läufe schreiben und löschen Dateien also in diesem
  Store, während die Zeilen in der Dev-DB landen. Ein `pnpm start` von Hand arbeitet ohne Rückfrage auf der
  Produktions-Datenbank. Zusätzlich lädt `loadLocalEnvFiles` in jedem Prozess nacheinander Dev-, Preview- und
  Produktions-Datei: Fehlt `DATABASE_URL` in der Dev-Datei, wird still die nächste verwendet.
- **Positiv:** Dev, Preview und Produktion haben drei getrennte Datenbank-Hosts; die Portal-E2E-Suite prüft die
  Dev-Datenbank gegen eine Allowlist.
- **Empfehlung:** Produktionswerte nicht in einer Datei halten, die Next automatisch lädt; `db:migrate:prod`
  kann sie aus einer eigens benannten Datei lesen. In den E2E-Konfigurationen `BLOB_STORE_ID` und
  `BLOB_READ_WRITE_TOKEN` ausdrücklich auf den Dev-Store setzen und den Wächter um den Store erweitern.
  `loadLocalEnvFiles` auf `.env.local` und `.env.development.local` beschränken.

### F06 · P2 · Schreibende Routen prüfen weder Herkunft noch Content-Type

- **Fundstelle:** `src/lib/auth/api.ts:26` (`withWorkspaceApiActor`),
  `src/server/portal/auth/with-portal-actor.ts:21`, `src/lib/http/read-json-body.ts:8`.
- **Problem und Auswirkung:** Kein Gate prüft `Origin` oder `Sec-Fetch-Site`, und `request.json()` nimmt auch
  `text/plain` an. Der Schutz gegen fremd ausgelöste Anfragen hängt allein daran, dass der Browser das
  Clerk-Cookie seitenübergreifend nicht mitschickt (`SameSite=Lax`). Für Seiten unter derselben Hauptdomain gilt
  das nicht: Ein Skript auf `invessiv.com` oder einer anderen Subdomain kann im Namen eines angemeldeten
  Mitglieds POST-Anfragen stellen, etwa Stunden gutschreiben, Leistungsanfragen annehmen oder Dateilinks anlegen.
  PUT, PATCH und DELETE sind durch die CORS-Vorabprüfung des Browsers geschützt.
- **Einordnung:** Aus dem Code abgeleitet, nicht im Browser nachgestellt. Voraussetzung ist eine Skript-Lücke
  oder fremd beeinflusster Inhalt auf einer Schwester-Domain.
- **Empfehlung:** Ein Helfer in `src/lib/http`, den alle drei API-Gates für Nicht-GET-Anfragen aufrufen: nur
  `Sec-Fetch-Site: same-origin` bzw. passender `Origin` zulassen. `readJsonBody` verlangt
  `Content-Type: application/json`.

### F07 · P3 · Lead-Adressen aus dem öffentlichen Formular landen ungeprüft in Links

- **Fundstelle:** `apps/web/src/server/contact/validation/shared/contact-field-schemas.ts:36`
  (`URL.canParse`), `packages/common/src/patterns/validation/form-validation-schemas.ts:9` (`url`),
  `src/server/workspace/leads/shared/lead-url-normalization-service.ts`,
  `src/components/workspace/leads/shared/lead-social-profiles/lead-social-profiles.tsx:62` und `:76`.
- **Problem und Auswirkung:** Das öffentliche Projektanfrage-Formular und die internen Lead-Schemas akzeptieren
  jedes URL-Schema, auch `javascript:`. Die Normalisierung erzwingt `https` nur scheinbar: Bei `javascript:`
  bleibt das Schema erhalten. Der Wert wird ohne Prüfung als `href` gesetzt. Ausnutzbar ist das derzeit nicht,
  weil React 19 solche Adressen blockiert; es ist aber die einzige Barriere zwischen anonymer Eingabe und
  Skriptausführung im internen Bereich.
- **Empfehlung:** Für `website_url` und `profile_url` `formValidationSchemas.httpUrl` verwenden, im Formular der
  Web-App ebenfalls nur http(s) zulassen und im Bauteil über `isOpenableUrl` verlinken.

### F08 · P3 · Einladungslink ist ein Inhaber-Token ohne Personenbindung

- **Fundstelle:** `src/server/portal/command-handler/redeem-portal-invitation.command-handler.ts:145`,
  `src/proxy.ts:6` (öffentliche Registrierung).
- **Problem und Auswirkung:** Wer den Link besitzt und ein beliebiges Konto anlegt, wird Kontakt des Kunden mit
  den eingeladenen Rollen, auch `portal_credentials`. Das ist eine bewusste Entscheidung („kein E-Mail-Abgleich“).
  Abgesichert ist der Link durch 256 Bit Zufall, Speicherung nur als Hash, Einmaligkeit, 7 Tage Gültigkeit und
  Widerruf. Das Restrisiko sind weitergeleitete oder falsch adressierte Einladungen.
- **Empfehlung:** Nach dem Einlösen das Team benachrichtigen und die E-Mail des einlösenden Kontos im
  Portal-Zugang anzeigen. Für Einladungen mit `portal_credentials` eine kürzere Gültigkeit oder eine Freigabe
  durch das Team erwägen.

### F09 · P3 · Kundendateien werden nicht auf Schadsoftware geprüft

- **Fundstelle:** `src/server/shared/files/file-inspection-service.ts:6`.
- **Problem und Auswirkung:** Uploads werden auf Typ, Signatur und Aufbau geprüft, aber immer als `unscanned`
  gespeichert. Das Team lädt Dateien von Kunden herunter und öffnet sie lokal; ein präpariertes PDF oder
  Office-Dokument erreicht so den Arbeitsrechner.
- **Empfehlung:** Einen Scanner hinter der vorhandenen Schnittstelle `FileInspectionAdapter` anbinden. Bis dahin
  ungescannte Kundendateien in der Oberfläche kennzeichnen.

### F10 · P3 · Kleinere Härtungen

- **Fundstelle und Problem:**
  - `src/server/shared/services/credential/credential-request-schemas.ts:19`: Das Adressfeld der Zugangsdaten
    nimmt beliebigen Text an. Die Oberfläche verlinkt nur über `toCredentialLink`; eine Schema-Prüfung fehlt als
    zweite Linie.
  - Env-Dateien: `FEATURE_PORTAL_ENABLED` und `WORKSPACE_ALLOWED_EMAILS` werden von keinem Code gelesen. Sie
    täuschen einen Schalter vor, den es nicht gibt.
  - `src/hooks/shared/use-conversation-thread.ts:88`: Nicht zugestellte Chatnachrichten liegen im
    `localStorage` und bleiben dort nach dem Abmelden, relevant auf geteilten Geräten.
- **Empfehlung:** Adressfeld auf http(s) beschränken, tote Variablen aus allen Env-Dateien und Vercel entfernen,
  wartende Nachrichten beim Abmelden löschen.

### F11 · P3 · Serverfunktionen laufen in einer US-Region

- **Fundstelle:** Antwort-Header der Produktions-Anmeldeseite (`X-Vercel-Id: fra1::iad1::…`).
- **Problem und Auswirkung:** Die Datenbank liegt in Frankfurt (`eu-central-1`), die Funktion lief in `iad1`
  (Washington). Kundendaten werden damit bei jeder Anfrage in den USA verarbeitet, und jede Abfrage überquert
  den Atlantik. Das ist keine Schwachstelle, aber für Datenschutz und Antwortzeit relevant. Gemessen habe ich
  nur diese eine Seite.
- **Empfehlung:** Funktionsregion des Vercel-Projekts auf `fra1` stellen und im Verarbeitungsverzeichnis
  festhalten.

## Prüfungen und Ergebnisse

| Prüfung                                                | Ergebnis                                                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Gate-Matrix aller 132 Routen (Suche und Lesen)         | Jede Route hat ein Gate; keine Ausnahme.                                                   |
| Seiten-Gates aller `page.tsx`                          | Jede geschützte Seite ruft ihren Guard selbst auf.                                         |
| `pnpm audit --prod`                                    | 4 kritisch, 31 hoch, 23 mittel, 6 gering (F01, F02).                                       |
| Vergleich der Env-Dateien über Kurz-Hashes, ohne Werte | Drei getrennte DB-Hosts; Blob-Token nur in der Produktions-Datei (F05).                    |
| Ein Abruf der öffentlichen Produktions-Anmeldeseite    | Fehlende Header bestätigt (F04); Clerk-Schlüssel `pk_live_`; Funktionsregion `iad1` (F11). |
| Zod-Verhalten für `z.url()` per Einzeiler              | `javascript:` und `data:` werden akzeptiert (F07).                                         |
| Lesender Lauf gegen die Dev-DB für F03                 | Bestätigt, siehe unten.                                                                    |
| Suche nach HTML-Senken                                 | Kein `dangerouslySetInnerHTML`, kein `innerHTML`.                                          |
| Env-Dateien im Repository                              | Nur `.env.example` eingecheckt, alles andere ignoriert.                                    |

**Dev-DB-Lauf zu F03.** Das Skript lag außerhalb des Repositories, prüfte vor dem Start die Dev-Datenbank gegen
`e2e/allowed-development-database.json` und führte nur `SELECT` aus (zwei davon mit Zeilensperre in einer
zurückgerollten Transaktion). Ein Actor mit Projekt-Bindung, die `customers.read` und `service_requests.*`
enthält, bekam die vollständigen Kundendaten (24 Felder, 1 Ansprechpartner), die volle Listenzeile, alle 3
Leistungsanfragen des Kunden und die Schreibsperre für eine Anfrage. Ein Kontroll-Actor mit nur `projects.read`
am selben Projekt bekam nichts davon. Dass der Server eine solche Bindung annimmt, ist nur am Code belegt, weil
die Dev-DB keine bindbare Rolle enthält.

**Nicht ausgeführt:** `pnpm lint`, `typecheck` und `test` (kein Code geändert), die E2E-Suiten sowie
`next build` und `next start` (wegen F05 bewusst nicht).

## Offene Fragen und Abdeckungslücken

- **Zu F03:** Gibt es in Produktion bindbare Rollen mit `customers.read` oder `service_requests.*`, die an
  Projekte vergeben sind? Das zeigt eine lesende Abfrage über `workspace_member_scoped_roles` (nur Zeilen mit
  `project_id`) und `role_permissions`.
- **Zu F06:** Liegen Kundenvorschauen oder andere fremd beeinflussbare Inhalte unter `*.invessiv.com`? Dann
  rückt F06 nach oben.
- **Zu F01:** Welche der Next-Advisories die Vercel-Plattform bereits abfängt, ist ungeprüft.
- **Zu F05:** Ob der Store aus der Produktions-Datei der echte Produktions-Store ist, lässt sich nur im
  Vercel-Dashboard bestätigen; die abweichende Store-ID spricht dafür.
- **Unbestätigte Beobachtung:** Das Entfernen eines Kontakts, dessen Portal-Mitgliedschaft Dateien hochgeladen
  hat, dürfte am Fremdschlüssel `files.uploaded_by_portal_membership_id` scheitern und als 500 enden. Das ist
  ein Funktionsfehler, kein Sicherheitsproblem.
- **Lücken:** Die oben als „nur inventarisiert“ genannten Handler und alle Komponenten sind nicht vollständig
  gelesen. F06 ist nicht im Browser nachgestellt. Die Produktionskonfiguration bei Vercel und Clerk (Regionen,
  Sitzungsdauer, Registrierungsregeln) habe ich nicht eingesehen.

## Vorschläge zur Skill-Verbesserung

Diese drei Ergänzungen wären für künftige Reviews wiederverwendbar. Sie sind nicht eingearbeitet.

1. **Anlass:** Ein Security-Auftrag hat andere Schwerpunkte als ein Architektur-Review. **Nutzen:** gleiche
   Prüftiefe bei jedem Security-Review. **Vorgeschlagener Text** (neuer Abschnitt unter „Prüfschwerpunkte“):
   „Sicherheit (bei Security-Aufträgen): Gate je Route als Matrix erfassen; für jede Regel aus Katalog oder
   Frontend die serverseitige Durchsetzung suchen; Antwort-Header, Herkunftsprüfung schreibender Routen und
   Link-Senken prüfen; Env-Trennung der Umgebungen ohne Ausgabe von Werten vergleichen.“
2. **Anlass:** Der größte Befund kam aus der Abhängigkeitsprüfung. **Nutzen:** bekannte Lücken werden nicht
   übersehen. **Vorgeschlagener Text:** „Bei Security-Reviews `pnpm audit --prod` ausführen und die Meldungen
   nach Relevanz für die App einordnen. Der Befehl ändert nichts.“
3. **Anlass:** `next start` und `next build` laden lokal die Produktions-Env-Datei. **Nutzen:** kein Review
   berührt versehentlich Produktionsdaten. **Vorgeschlagener Text** (unter „Findings absichern“): „Lokal weder
   `next build` noch `next start` ausführen, solange `.env.production.local` Produktionswerte enthält.
   Datenbankprüfungen nur lesend und nur gegen die Datenbank aus `e2e/allowed-development-database.json`.“
