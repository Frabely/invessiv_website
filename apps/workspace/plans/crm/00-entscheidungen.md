# CRM & Kundenportal — verbindliche Entscheidungen

> **Scope:** Planung für `apps/workspace`, den abschließenden UI-Nachlauf in `apps/web`, `packages/db`,
> `packages/common`, `packages/storage` und `packages/mail`.
>
> **Stand:** 16. September 2026 · geprüft und entscheidungsvollständig.
>
> **Umfang:** 35 einzeln merge- und deploybare Einheiten (Ordner 14 und 16 je in sechs Teil-PRs), insgesamt
> **116–153 Personentage** (Neuzuschnitt Feedbackrunden 29.09.2026: +9–11 T.)
> inklusive Tests, Reviewkorrekturen, Migrationen und Betriebsdokumentation.

## Ziel und Lieferprinzip

Ein produktionsreifes, ausschließlich von Invessiv genutztes CRM für zunächst zwei bis fünf
interne Nutzer. Es führt Kunden, globale Personen, Projekte, individuelle Projektleistungen, Aufgaben,
Onboarding-Bögen, Dokumente, Feedback, Portalnachrichten, Zugangsdaten, Renewals und informative
Stundenkontingente zusammen.

Jeder geordnete Ordner ist ein eigenständiger PR. Nach seinem Merge muss `master` vollständig
baubar, migrierbar und produktiv nutzbar bleiben. Dafür gilt je Ordner:

- Schemaänderungen sind mit der vorherigen App-Version kompatibel.
- Neue UI wird erst verlinkt, wenn ihr vollständiger Happy Path und ihre Fehlerzustände funktionieren.
- Noch nicht nutzbare Funktionen bleiben unsichtbar oder hinter einem serverseitigen Feature-Flag.
- Abhängige Tabellen, Handler und UI werden entweder gemeinsam geliefert oder bewusst erst später
  aktiviert.
- Jeder Ordner besitzt eigene Tests, Rollback-Hinweise und ein explizites Merge-Gate.
- Ziel sind **50–100 geänderte Dateien** einschließlich Tests und Migration. Ab 120 Dateien ist vor
  Beginn zu prüfen, ob sich die Einheit ohne Zwischenzustand teilen lässt. **200 geänderte Dateien
  sind eine harte Obergrenze**; darüber darf der Ordner nicht umgesetzt werden.

## Verbindliche Entscheidungen

### Produktgrenze und Rollen

- Strikt Single-Tenant ohne `tenant_id` und ohne vorbereitete Mandantenabstraktion.
- Jeder angemeldete Mensch besitzt eine persistierte `users.id`; Clerk authentifiziert, die eigene DB autorisiert.
- `workspace_members` und spätere `portal_memberships` modellieren Zugehörigkeit, nicht die globale Identität.
- `people` bleibt das fachliche CRM-Kontaktmodell und kann mit oder ohne Login existieren.
- Rollen sind persistierte, frei benennbare Bündel atomarer Permissions. Ein Mitglied kann mehrere Rollen besitzen;
  seine effektiven Rechte sind deren Vereinigung.
- Features, Commands und Bereiche verlangen Permissions und prüfen niemals einen hart codierten Rollennamen.
- Workspace- und Portalrollen liegen in getrennten Realms und sind nicht untereinander zuweisbar.
- Die geschützte Systemrolle `workspace_owner` besitzt alle Workspace-Rechte. Mindestens ein aktiver Owner bleibt
  erhalten; Vergabe und Entzug laufen über einen geschützten Flow.
- `roles.manage`, `members.manage`, `data.export`, `data.purge` und `security.audit` sind nicht delegierbar und können
  keiner benutzerdefinierten Rolle zugewiesen werden.
- `credentials.reveal` ist eine normale Permission. Sie liegt in der Owner-Rolle und in der gezielt zuweisbaren
  Systemrolle `workspace_credentials_manager`; ein separates `credentials_access`-Autorisierungsflag entfällt.
  Das Portal-Gegenstück `portal.credentials.reveal` liegt in der Systemrolle `portal_credentials` (Ordner 19).
- Fehlende Permission, unvollständige Identität und DB-Fehler lehnen den Zugriff fail-closed ab.
- Es gibt kein `customers.delete`: in Version 1 existiert kein Löschbutton, nur der Owner-Purge.
- Permissions kommen ausschließlich über Rollen; direkte User-Permissions gibt es nicht. Bereiche kennen nur ihre
  Permission (`WORKSPACE_AREA_PERMISSIONS`), nie eine Rolle.
- Clerk bleibt Identitätsanbieter. MFA ist optional und wird nicht durch die App erzwungen.
- Der erste Owner entsteht atomar über `WORKSPACE_BOOTSTRAP_CLERK_USER_ID`, nur solange kein aktiver Owner existiert.
  Es gibt keine E-Mail-Allowlist und keinen Fallback; bei DB-Fehlern bleibt der Zugang geschlossen.
- Sicherheitsrelevante Änderungen (Mitglieder, Rollen, Owner, später Credential-Reveal und Purge) landen in der
  append-only Tabelle `security_events`, nicht in `activities`.

### Zugriffsbereiche (Entscheidung des Nutzers, 14.09.2026)

Umsetzung in Ordner 07a–07c (Task 36–38), nach Projekten und vor Aufgaben.

- Rollen können zusätzlich **an einen Kunden oder ein Projekt gebunden** zugewiesen werden („Rolle X auf Kunde Y“).
  Rechte bleiben rollenbasiert: kein Deny, keine direkten User-Permissions, keine Attributregeln. Konstellationen wie
  „Projekt 1: Chat, Projekt 2: nur Aufgaben“ entstehen ausschließlich über Konfiguration in der UI.
- Effektive Rechte auf einem Datensatz = workspace-weite Rollen ∪ Rollen am Kunden ∪ (bei Projektdaten) Rollen am
  Projekt. Vererbung nur nach unten; eine Projektbindung öffnet keine kundenweiten Daten.
- Jede wirksame Bindung macht den Kundenkopf (Nummer, Anzeigename, Status) sichtbar, eine Projektbindung zusätzlich den
  Projektkopf. Darüber hinaus gilt nur, was die gebundenen Permissions erlauben.
- Die Systemrolle `workspace_owner` sieht immer alles, weil sie alle Permissions workspace-weit besitzt.
- Zuständigkeit (`owner_member_id`, Bearbeiter) gewährt **keine** Rechte. Zuständig werden kann nur, wer am Datensatz
  das in der Ownership-Registry deklarierte Recht hat. Rechteentzug wird nie durch Zuständigkeiten blockiert;
  Zuständigkeiten ohne Zugriff werden sichtbar markiert.
- Bindbar sind nur Permissions mit `scopable = true` (Kunden-, Projekt-, Aufgaben-, Datei-, Chat-, Renewal-, Stunden-,
  Credential- und Portalverwaltungsrechte); nur Rollen mit `scope_assignable = true` sind bindbar. Die DB erzwingt das
  per zusammengesetzten Fremdschlüsseln. Leads, Dashboard, Mitglieder, Rollen, Export, Purge und Audit bleiben
  workspace-weit.
- Ab Ordner 07b filtert jede CRM-Query über `accessScope`, jeder CRM-Schreibpfad prüft `canOn`. Fehlende Sichtbarkeit
  antwortet 404. Jede neue CRM-Permission wird bei ihrer Einführung als bindbar oder workspace-weit eingeordnet.
- Zugriffe verwaltet, wer `members.manage` besitzt. Jede Vergabe und jeder Entzug erzeugt genau einen
  `security_events`-Eintrag.
- Leads bleiben global. Der Zuschnitt gilt nur für den CRM-Bereich.

### Kunden und Personen

- Ein Kunde ist die Klammer für mehrere Projekte.
- Kundenstatus: `active`, `paused`, `archived`.
- Archiv ist reversibel und der einzige UI-Zustand zum Ausblenden; kein Papierkorb und kein
  Löschbutton in Version 1.
- Kundennummer, Anzeige `K0001`; stabil und eindeutig über alle Status. Seit Ordner 29 (Entscheidung des Nutzers,
  17.10.2026) wird sie beim Anlegen vergeben: Der Dialog schlägt die kleinste freie Nummer vor, der Vorschlag darf
  durch jede freie Nummer bis 999 999 ersetzt werden, eine bestehende (auch archivierte) nie. Danach ist sie nicht
  mehr änderbar. Plan: `29-kundennummer-vergabe/README.md`.
- Kundentyp `company | individual`; `display_name` ist Pflicht.
- **Der Anzeigename (`display_name`) ist eindeutig** — normalisiert über `lower(btrim(...))`, über alle Status
  einschließlich `archived`, erzwungen per Unique-Index (Migration in Ordner 04). Das ist der einzige Schutz gegen
  doppelte Kundenanlage: kein Idempotenzschlüssel, keine Ähnlichkeitssuche, keine Dublettenwarnung. Echte
  Namensgleichheit löst der Owner über einen unterscheidenden Anzeigenamen (Entscheidung des Nutzers, 13.09.2026;
  ersetzt die frühere Warn-statt-Verbot-Regel).
- Firmenname, Domain und USt-ID sind nicht unique.
- Kein Merge-Flow; seltene Dublettenbereinigung erfolgt kontrolliert über die Datenbank.
- Personen sind globale Datensätze. `customer_contact_assignments` ordnet eine Person beliebig
  vielen Kunden zu.
- Funktion, Rolle sowie abweichende geschäftliche E-Mail und Telefonnummer liegen an der Zuordnung.
- Jeder Kunde benötigt bei Anlage genau einen Primärkontakt. Kunde und Zuordnung entstehen atomar.
- Jeder Kunde besitzt genau einen internen Owner.
- Bis Ordner 20a ist `customers.owner_member_id` ein technischer Default: Kundenanlage und Lead-Konvertierung setzen
  ausschließlich das aktuelle aktive Mitglied. Es gibt bis dahin weder eine Owner-Auswahl noch einen einzelnen
  Customer-Owner-Wechsel.
- Die Kundenzuständigkeit wird erst in Ordner 20a nach dem vollständigen Kundenkontext bedienbar. Direkte Anlage und
  Lead-Konvertierung erlauben dann die bewusste Auswahl eines anderen aktiven Mitglieds mit wirksamem Kunden-Zugriff
  über `accessScope` und `canOn`; eine Übergangsprüfung für die Zeit vor Ordner 07b gibt es nicht.
- Ein einzelner Kunden-Owner-Wechsel ändert nur den Kunden. Bestehende Projekt-, Aufgaben-, Renewal- und
  Chat-Zuweisungen bleiben bewusst unverändert; so werden individuelle Verantwortungen nicht still überschrieben.
- Neue Projekte, kunden- oder projektbezogene Aufgaben, Renewals und Kundenchats übernehmen den jeweils fachlich
  passenden Owner nur als initialen Vorschlag. Danach sind sie unabhängig neu zuweisbar.
- Die atomare Übergabe aller offenen Zuständigkeiten eines Mitglieds folgt gesammelt in Ordner 22a und umfasst dann
  Kunden, Projekte, Aufgaben, Renewals und Chatverantwortung.
- Jedes aktive interne Mitglied darf Kunden, Projekte, Aufgaben, Renewals und Chats neu zuweisen; jede Änderung wird
  mit Actor, Alt- und Neuzuweisung protokolliert. Ab Ordner 07b gilt zusätzlich: Der Zuweisende braucht das
  Schreibrecht am Datensatz, der neue Zuständige das in der Registry deklarierte Recht (Abschnitt „Zugriffsbereiche“).
- Vor Deaktivierung eines Mitglieds ist die Übergabe sämtlicher aktiver Zuständigkeiten Pflicht. Ordner 03c führt die
  exhaustive Prüfung ein und sperrt die Deaktivierung, solange eine offene Zuständigkeit besteht. Die eigentliche
  Übergabe folgt bewusst gesammelt als Task 02f in Ordner 22a, nachdem alle besitzbaren Entitäten existieren. Der
  einzige aktive Owner ist geschützt.
  Jeder Schreibpfad, der eine Zuständigkeit setzt, sperrt die Membership des neuen Zuständigen (`FOR SHARE`) und prüft
  `active`; die Deaktivierung sperrt dieselbe Zeile vor der Zählung (Task 02d, „Bekannte Grenze“). Deaktivierte
  Mitglieder werden nicht Owner.
- Zuständigkeiten laufen über eine **exhaustive Registry** (`OwnableEntity` plus zunächst
  `satisfies Record<OwnableEntity, ResponsibilityCounter>` in Ordner 03c). Task 02f erweitert denselben Vertrag in
  Ordner 22a zu `satisfies Record<OwnableEntity, OwnershipAdapter>`. Eine neue besitzbare Entität in
  Ordner 07, 08, 11 oder 17 bricht den Typecheck, bis sie registriert ist — Vergessen ist damit ein
  roter Build und kein stiller Datenfehler.

### Mitarbeiter-Cockpit (Entscheidung des Nutzers, 17.09.2026)

Umsetzung in Ordner 06b als kompakte interne Kundenansicht. Der Dashboard-Ausbau ist bewusst vertagt;
Projekte erweitern die Ansicht erst nach Aufbau der Projektdomäne in Ordner 07.

- Task 08c liefert den Dialog für Kundenkopf, Status, Zuständigkeit und Primärkontakt. Er ist aus der
  Kundenliste und dem bestehenden Kundenformular erreichbar und verwendet ausschließlich customers-read.
- Website-Lead-Submissions, Leads, Anfragen und ein Lead-Einstieg gehören nicht zum CRM-Cockpit.
- Dashboard-Ansicht und Kundenauswahl sind vertagt. Sie werden später mit dashboard-read und customers-read,
  ausschließlich für eigene zugewiesene Kunden und vollständig URL-gesteuert umgesetzt.
- Projekte, Aufgaben, Renewals und Chat ergänzen nach ihren jeweiligen Domänen-Tasks denselben DTO- und
  Darstellungspfad. Es gibt keine zweite Kunden-Detaildarstellung.
- **Der Kunden-Cockpit-Dialog (Task 08c) ist die interne Mitarbeitersicht, nicht die Kundenportal-Sicht.**
  Er zeigt permission-abhängig, was der aufrufende Mitarbeiter zu diesem Kunden sehen darf — inklusive
  Daten, die das spätere Kundenportal (Ordner 12a ff.) dem Kunden bewusst nie zeigt, etwa Preise (Task 42:
  „Kein Portalzugriff auf Beträge") oder den internen Pipeline-/Prozessstand einer Anfrage
  (angefragt/angeboten/beauftragt). Zwei Mitglieder mit unterschiedlichen Permissions sehen für denselben
  Kunden unterschiedliche Sektionen; jede Sektion prüft ihre Permission unabhängig und fehlt vollständig,
  statt leer angezeigt zu werden.
- Geteilte UI-Bausteine (Karte, Badge, Liste, Empty-State aus Ordner 03d) dürfen für den Dialog
  wiederverwendet werden — das betrifft ausschließlich das Layout, nicht den Dateninhalt. Serverseitig
  bleibt die Trennung strikt: Der Cockpit-Handler liegt unter `src/server/workspace/**` und wird nie von
  einem Portal-Handler wiederverwendet (Abschnitt „Harte Sicherheitsgrenzen" in `AGENTS.md`).

### Projektleistungen und Templatekatalog (Entscheidung des Nutzers, 17.09.2026)

Umsetzung als Tasks 40–42a innerhalb von Ordner 07: Task 09 bleibt ein reines Datenmodell, Task 10
liefert zuerst die Projekt-UI. Nach Ordner 07a–07c folgen Katalog, Zuweisung und Werte, vor Aufgaben.

- **Lexware bleibt führend für Angebote, Rechnungen und Zahlungen.** Das CRM enthält keine
  Rechnungs- oder Zahlungslogik; Preise bleiben intern und sind nicht portalöffentlich.
- `line_item_templates` ist ein DB-basierter, versionierter und pflegbarer globaler Katalog mit Titel,
  Beschreibung, Preis in EUR-Cent, Preisart (`one_time`, `recurring`, `rate`), optionalem Intervall
  sowie Aktiv-/Archivstatus. Starttemplates sind Landingpage, Unterseite, zusätzliche Section,
  Wartung, SEO, Wartung + SEO und Stundensatz. Kombipakete sind eigene Templates.
- **Folgeplan Ordner 13d (11.10.2026):** Der verpflichtende Projektbezug wird dort abgelöst — eine Leistung gehört
  dann immer zu einem Kunden und höchstens zu einem Projekt (Wartung, freie Stunden, Workshops). Bis 13d gemergt
  ist, gilt der folgende Punkt unverändert.
- **Projektleistungen sind die einzige fachliche Heimat von Leistungen.** Jede gehört verpflichtend
  zu genau einem Projekt; der Kunde wird darüber abgeleitet. Kundenweite Positionen und
  `customer_packages` existieren nicht.
- Eine Projektleistung speichert einen vollständigen Template-Snapshot (Titel, Beschreibung, Preis,
  Preisart, Intervall) und optional die Quell-Template-ID als Herkunftsnachweis. Templateänderungen
  und Archivierungen wirken nie rückwirkend auf Snapshots.
- Bei der Zuweisung wird nur ein aktives Template ausgewählt. Titel, Beschreibung und Preis können
  vor dem Speichern individuell angepasst werden. Das spätere Kopieren vorhandener Leistungen eines
  Kunden erzeugt ebenfalls einen neuen Snapshot, gehört aber nicht zum ersten Ausbau.
- `line_item_templates.read` und `line_item_templates.write` steuern den workspace-weiten Katalog und sind nicht bindbar.
  `project_line_items.read` und `project_line_items.write` sind bindbar: Kundenbindung vererbt auf alle
  Kundenprojekte; Projektbindung gilt nur für dieses Projekt.
- **Leistungsarten (Neuzuschnitt Ordner 13c, 11.10.2026):** Eine Vorlage hat eine Art — `standard`, `hours`
  (Preis = Stundensatz, Menge beim Zuweisen) oder `feedback_round` — und einen Projektbezug (`existing_project` oder
  `new_project`). Die Zuweisung einer Stunden-Vorlage legt in einer Transaktion Projektleistung mit Menge,
  Kaufbuchung (`source = project_line_item`) und Projektzuweisung an; die Zuweisung einer Zusatzrunden-Vorlage fügt
  genau einen Rundenschritt ein. Beide entstehen immer als `confirmed` und sind in Status, Menge und Preisart fest.
- Projekt- und Kundenwerte werden ausschließlich aus Projektleistungen berechnet, nie gespeichert.
  `rate` ohne Menge ist ein Konditionswert und zählt nicht in die Umsatzsumme; eine Stunden-Leistung mit Menge zählt
  als Einmalwert (Satz × Stunden). Task 42a erweitert die bestehende
  Cockpit-View; eine zweite Kundenansicht entsteht nicht.
- Die Projekt-UI zeigt Leistungen, Aufgaben und Chat bis zu deren jeweiliger Lieferung als sichtbare,
  nicht interaktive „Coming soon“-Slots ohne CTA.

### Projekte und Aufgaben

- Projektstatus: `planned`, `active`, `paused`, `completed`, `cancelled`, `archived`.
- Projektstatus und fachliche Phase sind getrennt.
- Feste Phasenfolge: `onboarding`, `design`, `development`, `feedback`, `launch`, `maintenance`.
- Zusätzlich `workflow_key = standard_web_v1`, damit weitere Abläufe später additiv entstehen.
- Ein Projekt hat genau einen Owner und übernimmt bei Anlage den Kunden-Owner.
- Abrechnungsart: `fixed_price`, `hourly`, `retainer`, `internal`; ausschließlich EUR.
- Die kundensichtbare Prozessleiste (`process_steps`, `current_process_step`) ist Freitext. Zusätzlich werden
  **einzelne Feedbackrunden-Schritte** an beliebiger Stelle eingefügt, je Klick genau eine Runde
  (`feedback_round_positions`, Ordner 16); nur sie tragen Logik.
  Ein Freitext-Schritt „Feedback“ bleibt ein normaler Schritt — es gibt keine Label-Erkennung.
- Das Feedbackrunden-Kontingent ist die Anzahl der Rundenschritte (0–20, neue Projekte: 2);
  `included_feedback_rounds` wird serverseitig synchron gehalten und ist nie kleiner als die höchste vergebene
  Rundennummer.
- Budget und Stundensatz sind niemals portalöffentlich. **Aufgaben neu geplant am 21.09.2026 (mit dem Nutzer abgestimmt,
  Details in `08-aufgaben/README.md`):**

- Aufgaben sind flache Einzelobjekte ohne Parent, Unteraufgaben, Checklisten oder Handsortierung.
- Eine Aufgabe gehört zu genau einem Projekt; der Kunde folgt aus dem Projekt, es gibt keine Kundenspalte. Keine
  internen Aufgaben ohne Projekt und keine Aufgaben direkt am Kunden.
- Status: `open`, `in_progress`, `done`, `cancelled`. `cancelled` ersetzt Löschen; es gibt keinen Löschpfad.
- Jede Aufgabe hat genau einen aktiven internen Bearbeiter; Standard ist der Projekt-Owner.
- `action_side` (`internal | customer`) bestimmt, wer als Nächstes handeln muss. Der interne
  Bearbeiter bleibt auch bei Kundenaufgaben verantwortlich. Der Kunde sieht später nur „Wir“/„Sie“.
- `visible_to_customer` ist standardmäßig aus; `action_side = customer` erzwingt Sichtbarkeit.
- `done` speichert Zeitpunkt und Mitglied; intern darf jederzeit wieder geöffnet werden, jede Änderung ist eine
  Activity.
- Portal-Kontakte mit `portal.tasks.complete` erledigen Kundenaufgaben; Portalmitgliedschaft und Zeitpunkt werden als
  Herkunft protokolliert (`completed_by_portal_membership_id`, Ordner 13). Eine erledigte Aufgabe hat genau eine
  Herkunft — Mitglied **oder** Portalmitgliedschaft (DB-CHECK); die Portal-Herkunft ist nur bei
  `action_side = customer` zulässig. Wiederöffnen bleibt intern und leert beide Herkunftsspalten.
- Wiederholung: täglich, wöchentlich, monatlich oder jährlich. Jede Wiederholung erzeugt ein neues,
  flaches Aufgabenobjekt; der Rhythmus bleibt am ursprünglichen Termin verankert.
- Serienänderungen gelten wahlweise nur aktuell oder für zukünftige Exemplare.
- Fälligkeit nur als Datum (`due_on`), Geschäftszeitzone Europe/Berlin; keine Uhrzeit.
- Überfälligkeit bleibt sichtbar markiert; bis zur Glocke aus Ordner 20c zeigt das Dashboard eigene überfällige und
  bald fällige Aufgaben. Die einmalige In-App-Meldung folgt mit Ordner 20c.
- Aufgaben-Vorlagen (Task 12) sind zurückgestellt (`zurueckgestellt/12-onboarding-checkliste.md`).

### Portal und Kommunikation

- Zugang nur über explizite, einmalige Einladung an eine vorhandene Personenzuordnung.
- Einladungstoken nur gehasht speichern, sieben Tage gültig, nach Nutzung oder Widerruf ungültig.
- Bis Ordner 20c gibt es keine Einladungsmail: Der Link wird dem Einladenden genau einmal angezeigt und von ihm
  weitergegeben. Ab 20c versendet die Outbox die Einladung; die Kopierfunktion bleibt als Rückfall.
- Ein Clerk-Konto kann mehrere Firmen sicher wechseln; der Firmenwechsler gehört zu Version 1.
- Der aktive Firmenkontext wird serverseitig gegen die Mitgliedschaft geprüft. Portal-Handler
  akzeptieren keine ungeprüfte `customerId` als Autorisierung.
- **Portalrollen je Kontakt (abgestimmt 23.09.2026, ersetzt „derselbe Portalumfang je Firma“):** Jeder Kundenkontakt
  hat einen eigenen Login und je Firma eine eigene Mitgliedschaft. Portalrollen liegen im Realm `portal` derselben
  Rollen-Engine, werden intern definiert (`roles.manage`) und je Mitgliedschaft zugewiesen (`portal.manage`).
  Kontakte derselben Firma dürfen verschiedene Rollen haben. Der Kunde verwaltet in Version 1 nichts selbst.
- Jeder Portal-Ordner führt die Portal-Permissions seines Moduls selbst ein und ergänzt die Systemrolle
  `portal_standard`. Das Fundament (Ordner 12a) bringt nur `portal.access`. **Ausnahme (06.10.2026):** Die
  `portal.credentials.*`-Rechte aus Ordner 19 liegen nur in der Systemrolle `portal_credentials`.
- Portalrollen gelten vorerst für die ganze Firma. Der Projektbezug ist vorbereitet: Jede Portal-Query filtert über
  `portalAccessCondition`, jede Portal-Mutation prüft `portalCanOn`; projektgebundene Portalrollen kommen später
  additiv, ohne fertige Module umzubauen. Firmenweite Module (Chat, Onboarding-Bogen) verlangen dann eine
  firmenweite Rolle.
- Portalrouten nutzen englische Slugs (`/portal/[customerId]/projects|files|assets|messages|onboarding|services`,
  `/portal/invite/[token]`); die Portal-Navigation ist eine Registry (`PORTAL_NAV_ITEMS`) mit `requiredPermission`.
- Das Portal ist für eingeladene Kontakte aktiv; jede Anfrage prüft die Mitgliedschaft und die wirksamen Portalrollen.
- Kunden können Leistungen **preisfrei anfragen** (Ordner 13c, Neuzuschnitt 11.10.2026): aus freigegebenen
  Katalogvorlagen (Titel und eigener Kundentext, nie Preis) oder als Freitext. Status
  `requested → offered (optional) → accepted | declined`, dazu `withdrawn` durch den Kunden aus `requested`.
  Die Vorlage gibt den Projektbezug vor, final entscheidet das Team beim Annehmen (bestehendes oder im selben
  Schritt neu angelegtes Projekt; aus Freitext auf Wunsch eine neue Vorlage). Das Angebot entsteht weiter außerhalb.
  Es gibt keine Portalseite `services`: Das Modul ist Widget und Dialog. Details:
  `13c-portal-leistungsanfragen/README.md`.
- Widerruf wirkt sofort; historische Nachrichten und Audit-Einträge bleiben erhalten.
- Vor der ersten Einladung bestätigt ein Mitarbeiter eine Vorschau aller sichtbaren Projekte,
  Aufgaben, Dateien und Stunden. Diese Vorschau ist die Owner-Portalsicht aus Ordner 13 (siehe unten), keine eigene
  Vorschau-Route.
- Portalsprache wird pro Person gespeichert (`de | en`).
- Ein gemeinsamer Chat pro Kunde; Lesestände immer pro Portalmitglied.
- Jeder Kundenchat besitzt genau einen internen Verantwortlichen, initial den Kunden-Owner. Die Zuständigkeit kann in
  Ordner 13a unabhängig geändert werden und gewährt selbst keinen Zugriff.
- Nachrichten sind unveränderlich. Nur der Owner darf rechtswidrige Inhalte protokolliert ausblenden.
- Chatnachrichten referenzieren nur vorhandene, explizit portalöffentliche Dateien.
- Kunden erhalten gebündelte E-Mail-Hinweise, höchstens **einmal je 12 Stunden** je Mitgliedschaft.
  Das Fenster liegt als Konstante `PORTAL_DIGEST_WINDOW_HOURS` in `packages/common`; die Umstellung
  auf 24 Stunden ist eine Zeile und keine Migration.
- Kundenmails sind abschaltbar: `portal_memberships.email_notifications_enabled`, Default true. Der
  Wert wird bereits beim Einladen gesetzt. Sichtbare Schalter für interne Nutzer und Portalmitglieder
  werden erst mit dem E-Mail-Versand in Ordner 20c aktiviert; vorher wäre eine Einstellung ohne Wirkung irreführend.
  Der Outbox-Job filtert darauf in der Abfrage.
- Interne Benachrichtigungen bleiben bei einem 15-Minuten-Fenster; für die Reaktionszeit im Alltag
  ist Schnelligkeit gewünscht, und interne Mitglieder sind keine Kunden.
- Keine freien CRM-Mails und kein Mail-Eingang in Version 1.
- Systemmails nutzen eine Invessiv-Reply-To-Adresse. Versand und Fehler werden gespeichert; kein
  Öffnungs- oder Klicktracking.

**Portal-Dashboard (Entscheidung des Nutzers, 26.09.2026; Details E1–E24 in
`13-portal-dashboard/21-portal-dashboard.md`):**

- **Widget-Registry als einziger Einhängepunkt:** Jede Portal-Karte ist ein Eintrag in `PORTAL_WIDGET_LAYOUT` mit
  stabilem Key, `order` in Zehnerschritten, Spans je Breakpoint, `openMode` (`dialog` | `expand` | `dock` | `none`)
  und Scope (Kunde/Projekt). Folge-Ordner bauen keine eigenen Dashboard-Blöcke, sondern stellen ihr Widget in der
  Registry von Mock auf echte Daten um (`mock: false` plus eigene Portal-Permission als `requiredPermission`).
- **Mock-Widgets und organisatorisches Rollout-Gate:** Noch nicht gebaute kundensichtbare Features erscheinen als
  Mock-Widget mit sichtbarem „Bald verfügbar“-Badge und ohne erfundene Werte. Das ist nur zulässig, weil Kunden erst
  nach dem letzten kundensichtbaren Feature-Ordner eingeladen werden. Es gibt dafür bewusst **kein** Feature-Flag;
  bis dahin sieht nur der Owner das Portal.
- **Owner-Portalsicht:** Der Workspace-Owner öffnet jedes Kundenportal — auch produktiv — lesend über „Portal
  ansehen“ im Cockpit. Lesen, öffnen und herunterladen ja, schreiben nie (Schreibrouten verlangen typseitig einen
  `PortalActor`). Banner „Portalansicht von …“, deaktivierte Aktionen verlinken ins CRM, jeder Aufruf erzeugt das
  Security-Event `portal_owner_view_opened`. Nicht-Owner erhalten 404. Lese-Handler nehmen einen `PortalReader`
  (Mitgliedschaft oder Owner-Sicht); die Owner-Sicht ist ein Portal-Konstrukt, kein Workspace-Handler.
- **Ansprechpartner portalöffentlich:** Name und E-Mail des Kunden-Owners und einer abweichenden Projektleitung sind
  bewusst im Portal sichtbar. Mitarbeiter-IDs, Rollen, Bearbeiter von Aufgaben und Historie bleiben intern.
- **Beide Aufgabenseiten:** Das Portal zeigt „Von Ihnen benötigt“ (`action_side = customer`) und „Daran arbeiten
  wir“ (`action_side = internal AND visible_to_customer`); nur offen/erledigt, kein Bearbeitername.
- Gebuchte Projektleistungen sind nicht portalsichtbar; Leistungsanfragen (Ordner 13c) zeigen nie Preise.
- Kein Neuigkeiten-Feed im Dashboard; er folgt mit den Benachrichtigungen (Ordner 20c). Das Verschieben von Widgets
  ist ein eigener späterer Ordner.
- **Portal-Hinweise (Entscheidung des Nutzers, 19.10.2026; Details in `31-portal-hinweise/README.md`):** Das Team
  veröffentlicht Störungs-, Wartungs- und Infohinweise für alle Kunden oder für einen Kunden, optional mit einem
  Screenshot. Im Portal erscheinen sie als Dashboard-Widget, das nur bei einem sichtbaren Hinweis existiert. Kunden
  können es nicht ausblenden, und „Behoben“ blendet sofort aus. Verwaltet wird nur auf der CRM-Seite
  `crm/portal-notices` mit den workspace-weiten Rechten `portal_notices.read/write`.

### Onboarding und Medien (Entscheidung des Nutzers, 16.09.2026)

Umsetzung der Medien in Ordner 14 (Task 51–56, Neuzuschnitt 28.09.2026), des Onboardings in Ordner 15
(Task 63–70, Neuzuschnitt 30.09.2026; ersetzt die Ordner 15b/15c mit Task 44–47).

- **Medienarten und Limits.** Formate, Limits und Vorschauregeln stehen verbindlich in
  `14-dateien/README.md` (`UPLOAD_LIMIT_BY_KIND` in `packages/common`, Limits je Endung: PDF/PPTX
  100 MB, DOCX/XLSX 50 MB, TXT/CSV 10 MB, Bilder 40 MB, SVG 5 MB, Video 200 MB als Einzel-PUT ohne
  Multipart, Schrift 10 MB). SVG ist mit Inhaltsprüfung erlaubt; Archive, HTML und
  makrofähige Office-Formate bleiben ausgeschlossen. HEIC wird angenommen, aber nicht im Browser
  vorgeschaut.
- **Große Dateien laufen über einen Link** (Zeile in `files` mit `source = 'link'`, nur `https`). Der
  Server ruft eine solche URL niemals ab — kein Thumbnail, kein Metadatenabruf, keine Vorschau.
- **Rundenfreier Portal-Upload.** Der Kunde lädt Assets ohne Feedbackrunde hoch; Kontingent und
  Runden bleiben unberührt. Feedbackrunden (Ordner 16) nutzen denselben Upload und hängen die fertige
  `files`-Zeile danach über `feedback_round_id` und `feedback_item_id` an einen Feedback-Punkt, statt einen
  zweiten Pfad zu bauen.
- **Eigene Uploads sieht der Kunde.** Ein Kundenupload ist per CHECK immer
  `visible_to_customer = true`. Für interne Uploads gilt die Freigabepflicht unverändert.
- **Der Onboarding-Bogen ist ein strukturiertes Formular**, kein Dateiabwurf: Texte werden ins Feld
  geschrieben, Assets hängen am zugehörigen Feld. Ziel: Nach dem Onboarding muss nichts mehr einzeln per Mail
  nachgefordert werden. Details: `15-onboarding/README.md`.
- **Sammelaufgabe „Onboarding prüfen“ (Task 68).** Beim ersten Absenden entsteht eine typisierte interne Aufgabe je
  Bogen (`tasks.onboarding_form_id`), dem Projekt-Owner zugewiesen, sonst dem Kunden-Owner; ohne aktiven Owner
  entsteht keine. Eine Aufgabe hat höchstens eine Herkunft (Feedbackrunde oder Bogen).
- **Pflegbarer Baukasten (Neuentscheidung 30.09.2026).** Bausteine (Blöcke mit Feldern) und Vorlagen (geordnete
  Blockauswahl) liegen in der Datenbank und werden im CRM gepflegt — wie der Leistungskatalog. Feldtypen sind ein
  fester Satz im Code (Const-Objekt + DB-CHECK); Texte liegen in eigenen Lokalisierungstabellen je Element, Pflicht
  ist mindestens eine Sprache. Die frühere Entscheidung „Fragen als Const-Objekt, keine Pflegeoberfläche“ ist
  aufgehoben.
- **Snapshot je Projekt.** Genau ein Bogen je Projekt, entstanden als tiefe Kopie einer Vorlage; Katalog und Bogen
  teilen dieselben Definitionstabellen (`questionnaire_blocks.owner_form_id`). Blöcke und Fragen sind je Kunde
  entfernbar und ergänzbar. Katalogänderungen wirken nie auf bestehende Bögen.
- **Vorbefüllung.** Firmenweite Blöcke (`carry_over`) übernehmen Antworten und Dateien aus dem letzten
  abgeschlossenen Bogen desselben Kunden; einzelne Felder werden aus CRM-Daten vorbelegt. Kein Zurückschreiben ins
  CRM.
- **Was feststeht, wird nicht gefragt.** Projektleistungen erscheinen nur lesbar und werden bestätigt; sie werden
  beim Abschluss eingefroren.
- **Antworten sind relationale Zeilen** (Feld plus Wert oder Option), kein `jsonb` und kein Array.
  Mehrfachauswahl sind mehrere Zeilen. Autosave je Feld, serverseitig, last write wins je Feld.
- **Ablauf:** `draft → open → submitted ⇄ changes_requested → completed`. Nach dem Absenden prüft das Team je Block;
  Rückfragen gehen als Nachforderung ans Portal (nur diese Blöcke editierbar) oder in die Call-Agenda.
- **„Onboarding abgeschlossen“ ist der Bogenstatus `completed`**, gesetzt intern, wenn alle Pflichtangaben da sind
  und der Onboarding-Call stattgefunden hat (Datum). Die Projektphase kann dabei auf `design` weiterschalten. Danach
  ist der Bogen dauerhaft nur lesbar; weitere Dateien kommen über Dateibereich, Chat oder Aufgaben.
- **Keine Aufgaben-Verzahnung.** Der Bogen hakt keine Kundenaufgaben ab; beim Absenden entsteht nur eine interne
  Sammelaufgabe „Onboarding prüfen“.
- **Keine Passwörter im Bogen.** Abgefragt werden nur Fakten (Zugangs-E-Mail, Domain, Anbieter); Konten und
  Zugangsdaten liegen im Credentials-Bereich (Ordner 19).
- **Onboarding-Termin** über einen Buchungslink am Mitarbeiter (`workspace_members.booking_url`).
  Der Kunde sieht den Link des Projekt-Owners, ersatzweise des Kunden-Owners, und öffnet ihn erst nach einem
  ausdrücklichen Klick; kein Fremdskript im Portal. Eine eigene Terminverwaltung ist nicht Teil von Version 1.

### Feedbackrunden

Neuzuschnitt 29.09.2026 (mit dem Owner abgestimmt); vollständige Spezifikation in `16-feedbackrunden/README.md`
(Task 57–62, ersetzt Task 22 und 23).

- Eine Feedbackrunde gehört immer zu genau einem Projekt; `project_id` ist Pflicht. Kommunikation
  ohne Projektbezug läuft über den Chat.
- **Wir erzeugen die Runde** durch „Runde übergeben“ (Vorschau-Link, „Was ist neu“, optionale Frist) — nur bei
  aktivem Projekt mit Rundenschritt n, das am Feedbackschritt steht, ohne aktive Runde, ohne Abnahme und im Kontingent.
- Rundennummer fortlaufend je Projekt ab 1. Höchstens eine aktive Runde je Projekt.
- Status: `open` → `submitted` → (`in_discussion`, überspringbar) → `in_progress` → `completed`; dazu `approved`
  (Abnahme). Seit Task 80 gibt es keine globale Rückgabe an den Kunden mehr; stattdessen **Rückfragen pro Punkt**
  (Ordner `28-feedback-rueckfragen`): sofort im Portal sichtbar, Antwort direkt am Punkt ohne erneutes Einreichen,
  höchstens eine offene Rückfrage je Punkt, Abschluss erst ohne offene Rückfragen, „Noch offen“ jederzeit wählbar und
  eine interne Ergebnishistorie. „Gespräch anfordern“ bleibt. Bereits zurückgegebene Runden bleiben bearbeitbar und
  lassen sich normal erneut einreichen.
- Der Kunde sammelt **Feedback-Punkte** (Bereich aus der Seitenliste des Projekts oder „Allgemein“, optional Art
  Änderungswunsch/Fehler, Text, Dateien) in einem **serverseitigen, versionierten Entwurf** und reicht ein; danach ist
  die Runde unveränderlich.
- Intern bekommt jeder Punkt ein Ergebnis (umgesetzt / nicht umgesetzt / Zusatzleistung, die letzten beiden mit
  Antwort). Abschluss erst, wenn alle Punkte bewertet sind; der Kunde sieht die Ergebnisse ab dann.
- Beim Einreichen entsteht eine typisierte interne Sammelaufgabe je Runde (`tasks.feedback_round_id`), die dem
  Rundenstatus folgt.
- **Abnahme:** Der Kunde gibt ohne Änderungen frei (offene Runde ohne Punkte) oder nimmt nach der letzten
  abgeschlossenen Runde ab — immer mit Bestätigungsdialog und `confirmFinal`. Endgültig, keine Rücknahme in
  Version 1. Danach steht die Prozessleiste hinter der abgenommenen Runde.
- Das Rundenkontingent ergibt sich aus den Rundenschritten in der Prozessleiste (neue Projekte: 2 vor „Launch“), intern
  änderbar durch Einfügen oder Entfernen einzelner Rundenschritte. Frühes Feedback ist ein normaler Rundenschritt,
  z. B. hinter „Design“, und zählt ins Kontingent.
- Zusatzrunden bucht der Kunde über Leistungsanfragen (Ordner 13c); bis dahin fügt das Team intern einen Rundenschritt ein.
  Der neue Schritt landet hinter der letzten Runde bzw. hinter dem aktuellen Schritt, wenn das Projekt schon weiter
  ist — höchstens 20, nie nach einer Abnahme.
  Das Portal nennt keinen Betrag.
- Übergabe, Abschluss und Abnahme verändern die Projektphase niemals.
- Benachrichtigung bis Ordner 20c ausschließlich über Chat-Systemnachrichten.
- **Ergebnishistorie (Task 78, Ordner 28):** Ergebnisse lassen sich in `submitted`, `in_discussion` und
  `in_progress` auf „Noch offen“ zurücksetzen. Jede tatsächliche Ergebnisänderung wird intern in derselben
  Transaktion historisiert, auch die automatische Rücknahme beim Bearbeiten zurückgegebener Entwürfe. Bestehende
  Ergebnisse erhalten ihren Ausgangseintrag erst bei der ersten Änderung; unveränderte Aktionen schreiben nichts,
  Command-Kennungen erkennen Wiederholungen. Portal-Antworten enthalten keine Historie. Kein Backfill und kein
  Feature-Schalter.
- **Rückfragen-Server (Task 79, Ordner 28):** Stellen, Schließen und Portal-Antwort sind als APIs verfügbar,
  mit höchstens einer offenen Rückfrage pro Punkt. Stellen nimmt ein vorhandenes Ergebnis atomar samt Historie
  zurück; offene Rückfragen sperren jede Ergebniswahl und den Rundenabschluss. Wiederholungen werden
  aktionsübergreifend am Punkt erkannt, jede neue Aktion erhöht dessen Version genau einmal. Nur neue Fragen
  und Antworten erzeugen eine Chat-Systemmeldung ohne Frage-/Antworttext. Öffentliche DTOs enthalten keine
  Autoren- oder Command-Kennungen und keine internen Ergebnisse vor Abschluss. Kein Feature-Schalter.
- **Rückfragen-UI und Ablösung (Task 80, Ordner 28):** Das Team stellt Rückfragen am Punkt im Cockpit und schließt
  sie bei Bedarf mit Pflichthinweis; die Ergebniswahl ist dann gesperrt. Der Kunde sieht offene Rückfragen über einen
  Hinweis mit Sprunglinks und antwortet am Punkt. Fortschritt und Abschlussdialog zählen erledigte Punkte (Ergebnis
  und keine offene Rückfrage) und offene Rückfragen über dieselbe Ableitung. Die Übergänge
  `submitted`/`in_discussion` → `open` sind entfernt; ein alter Tab bekommt `INVALID_TRANSITION` mit
  Neuladehinweis. Status `open`, `customer_notice` und `FeedbackRoundReturned` bleiben für den Bestand.

### Dateien

Neuzuschnitt 28.09.2026 (mit dem Owner abgestimmt); die vollständige Spezifikation steht in
`14-dateien/README.md`, Betriebsschritte in `14-dateien/VERCEL-SETUP.md`.

- **Privater** Vercel-Blob-Store hinter einem anbieterneutralen `StorageAdapter` (`packages/storage`);
  Upload und Download über kurzlebige presigned URLs, nie über dauerhaft öffentliche Links.
- Formate und Limits je Art in `UPLOAD_LIMIT_BY_KIND` (Dokument, Bild inkl. SVG, Video, Schrift);
  keine alten binären oder makrofähigen Office-Formate, kein HTML, keine Archive.
- 20 Dateien und 1 GB je Sammelupload; größere Dateien über einen Link.
- Die ZIP-Grenzen (`MAX_ARCHIVE_FILES`, `MAX_ARCHIVE_BYTES`) werden in PR 14.4 **gemessen**, nicht
  geschätzt. Startwerte 100 Dateien und 300 MB gelten als unbestätigt, bis der Durchsatz des
  Blob-Stores gegen das Zeitbudget der Function belegt ist. Passt es nicht, sinkt die Grenze.
- Flache Ablage **ohne** Kategorien; Einordnung abgeleitet aus Herkunft und Sichtbarkeit, dazu eine
  optionale Notiz. Dateien und Links liegen in einer Tabelle `files` (`source = upload | link`).
- Der Scope einer Datei ist hierarchisch: immer ein Kunde, optional ein Projekt, ab Ordner 16 optional eine
  Feedbackrunde samt Punkt (dann ist das Projekt Pflicht). Es gibt keinen exactly-one-scope-CHECK.
  Projektzuordnung ist intern änderbar, außer bei Feedbackdateien.
- Neue interne Dateien sind intern; Portalzugriff erst nach expliziter Freigabe in der DB-Abfrage.
- Keine Versionierung. Erneute Uploads sind unabhängige Dateien.
- Portalnutzer entfernen und bearbeiten nichts, auch keine eigenen Uploads; Korrekturen laufen über
  den Chat.
- Prüfung von Erweiterung, normalisiertem MIME-Typ, Dateisignatur bzw. Container- und SVG-Inhalt und
  Größe. Kein SHA-256 in Version 1.
- `FileInspectionAdapter` mit `unscanned | pending | clean | rejected | error`; Version 1 nutzt
  einen No-op-Adapter und speichert `unscanned`. Das akzeptierte Risiko wird dokumentiert.
- Nie finalisierte `pending`-Zeilen dürfen nach 24 Stunden technisch bereinigt werden (Job in
  Ordner 20c). Erfolgreiche Kundendokumente werden nie automatisch gelöscht.

### Zugangsdaten

Neuzuschnitt 06.10.2026 (mit dem Owner abgestimmt); vollständige Spezifikation in `19-credentials/README.md`
(Task 17, 18 und 71). Ersetzt „nur kundenweit“ und „niemals Portalzugriff“.

- Ein Zugang gehört immer zu einem Kunden und optional zu einem Projekt (`customer_credentials.project_id`, Muster
  `files`). Die Projektzuordnung ist intern änderbar.
- Felder: Titel, Typ, URL, Benutzername, ein Geheimnis (Passwort oder API-Key), verschlüsselte Notiz.
- AES-256-GCM je Feld direkt mit dem aktiven Hauptschlüssel, zufälliger Nonce, Auth-Tag, Schlüsselversion und AAD aus
  Formatversion, Kunde, Credential-ID und Feldname. Kein Datenschlüssel je Datensatz.
- Schlüsselring `CRM_CREDENTIALS_KEYRING` serverseitig in Vercel und identisch offline im Passwortmanager gesichert.
- Schlüsselwechsel: neue Version anhängen, Rekey-Skript schreibt alle Zeilen um, fortsetzbar und idempotent.
- Listen und Exporte entschlüsseln nie. Klartext nur über Einzel-Reveal, je Anfrage genau ein Feld.
- Anlegen, Ändern, Löschen, Freigabe und Aufdecken stehen ohne Geheimwert und ohne Titel in `security_events`;
  `activities` bekommt keine Credential-Einträge. Abgewiesene Versuche werden wie bei allen CRM-Endpunkten nicht
  gespeichert.
- **Portal:** Der Kunde sieht nur intern freigegebene Einträge (`visible_to_customer`) und eigene, legt Zugänge an,
  ändert sichtbare und darf sie einzeln aufdecken. Er löscht nichts. Voraussetzung ist die gezielt zugewiesene
  Systemrolle `portal_credentials`; `portal_standard` enthält die Rechte bewusst nicht.
- Das Risiko „Portal-Aufdecken ohne erzwungene MFA“ ist akzeptiert und in `19-credentials/README.md` beschrieben.
- Keine TOTP-Secrets, keine frei benennbaren Geheimfelder.

### Renewals, Stunden und Aufbewahrung

- Renewal-Typen: Domain, Hosting, SSL, Lizenz und `other` mit Pflichtbezeichnung.
- Jeder Eintrag hat einen Bearbeiter, initial den Kunden-Owner.
- In-App-Erinnerung bei 30, 14 und 7 Tagen sowie einmalig bei Überfälligkeit; keine normalen
  internen Reminder-Mails.
- Renewals sind rein intern; es gibt kein Portal-Widget dafür (bestätigt 26.09.2026).
- **Stunden (Neuzuschnitt 08.10.2026, Details in `20-stunden-und-history/README.md`):** Gekaufte Stunden gehören zum
  Kunden und entstehen als unveränderliche Kaufbuchungen (`customer_hour_purchases`); verringert wird nur über eine
  Korrekturzeile und nie unter die zugewiesene Summe. Es gibt keinen Zeitraum und keinen Verfall.
- Freie Stunden werden Projekten zugewiesen (`project_hour_allocations`) und sind damit für andere Projekte geblockt.
  Nicht verbrauchte Stunden lassen sich jederzeit ausdrücklich freigeben; ein überzogenes Projekt bedient sich nie
  automatisch aus einem anderen Projekt oder aus dem freien Rest.
- Zeitbuchungen (`project_time_entries`) gehen immer auf genau ein Projekt, in 15-Minuten-Schritten, optional mit
  einer Aufgabe desselben Projekts. Überziehung ist erlaubt und sichtbar. Eine Aufgabe braucht nie eine Buchung.
- Eine Buchung kann als Kulanz markiert sein (`billable = false`): sichtbar, aber nicht angerechnet.
- Interne Rechte: `hours.read`, `hours.write` (Zeit buchen) und `hours.manage` (gutschreiben, zuweisen, freigeben;
  nur Owner und eigene Rollen).
- Stunden sind informativ, keine Rechnungsgrundlage und keine Lexware-Schnittstelle.
- Alle Kauf- und Zeitbuchungen sind portalöffentlich — ohne Sichtbarkeitsschalter je Buchung (bestätigt 26.09.2026).
  Das Formular weist ausdrücklich darauf hin. Änderungen und Löschungen von Zeitbuchungen werden mit
  Vorher-/Nachher-Werten protokolliert. Im Portal trennen zwei Rechte den Stand (`portal.hours.read`) von den
  einzelnen Buchungen (`portal.hours.entries.read`); beide liegen in `portal_standard`. Das Widget „Stunden“
  erscheint, sobald der Kunde eine Kauf- oder Zeitbuchung hat.
- Additiv: Stunden über die Zuweisung einer Stunden-Vorlage — im Cockpit oder beim Annehmen einer Leistungsanfrage
  (Ordner 13c, `source = project_line_item`, gutgeschrieben erst nach interner Annahme) — und später die monatliche
  Zubuchung aus Wartungsverträgen (Ordner 20c), jeweils als Kaufbuchung mit eigener `source`.
- Pausierte Kunden nach 180 Tagen, archivierte nach 90 Tagen zur manuellen Aufbewahrungsprüfung
  vorschlagen. Frist pro Kunde überschreibbar; keine automatische Löschung.
- Kein Purge-Button. Ein getesteter Owner-Command bietet Vorschau, widerruft Zugriffe, entfernt
  Blobs idempotent und löscht danach DB-Daten. Fehler bleiben als wiederholbarer Job sichtbar.

### Jobs, Outbox und Backup

- Transaktionale DB-Outbox für Systemmails, Benachrichtigungen, Aufgabenserien, Renewals,
  Uploadbereinigung und Purges.
- Jobs haben Idempotenzschlüssel, Status, Versuchsanzahl, nächsten Versuch, Lease und letzten Fehler.
- Workspace-Glocke mit Lesestand pro internem Mitglied. Nur dauerhaft fehlgeschlagene kritische
  Jobs und Sicherheitsprobleme erzeugen interne E-Mails.
- **Digests sammeln, sie verwerfen nicht.** Eine Digest-Mail nennt alle Ereignisse seit dem letzten
  Versand an diesen Empfänger („drei neue Nachrichten in zwei Projekten"), nie nur das erste. Der
  Idempotenzschlüssel schützt gegen doppelten **Versand**, nicht gegen das Sammeln.
- Neon bleibt im vorhandenen kostenlosen, über Vercel angebundenen Tarif.
- **Vorgezogen am 22.10.2026:** [Ordner 20-0](20-0-kundendaten-backup/README.md) vor 20a und weiteren Features;
  Status offen, Aufwand 3–5 Tage. Die historische Gesamtschätzung im Kopf wurde nicht neu kalkuliert.
- Täglicher verschlüsselter DB-Dump über GitHub Actions in separates Speicherkonto außerhalb von Neon/Vercel.
- Eine Backup-ID verbindet vollständige DB, Blob-Dateien, produktiven Code-/Migrationsstand und Konfiguration.
  `CRM_CREDENTIALS_KEYRING`, Backup-Entschlüsselungsschlüssel und Notfallzugänge liegen versioniert im separaten Tresor.
- Gemeinsame Aufbewahrung 30 Tage; Dateien und Schlüssel bleiben für jede noch vorhandene Generation verfügbar.
  Ersetzt zwölf Monatskopien und 90 Tage Dateikopien. Unabhängige Fehler-/Ausfallüberwachung ist Pflicht.
- Ziel: RPO ungefähr 24 Stunden bei erfolgreichen Tagesläufen, RTO 4 Stunden durch Drill nachzuweisen.
  Erster vollständiger Restore vor Abschluss, danach monatlich. Zuerst gesicherten Schema-/Codestand restaurieren,
  neuere Migrationen anschließend auf einer Kopie testen.

### Infrastruktur-Prämissen (verbindlich)

Diese Werte tragen das gesamte asynchrone Design. Wer sie ändert, ändert die Abnahmekriterien von
Ordner 20c, 20d, 16, 18 und 21 mit.

**Laufende Kosten bleiben bei Vercel Pro. Kein zusätzlicher Dienst, kein Neon-Upgrade.** Das ist
eine Randbedingung des Designs, keine Nebenbemerkung: der Cron-Takt ist so gewählt, dass er in das
kostenlose Neon-Kontingent passt.

- **Vercel-Plan: Pro** (vorhanden). Erlaubt minutengenaue Cron-Ausdrücke und mehrere Cron-Einträge.
- **Kein Hobby-Plan.** Dort wäre nur ein Lauf pro Tag möglich; Reminder, Digests, Retry, Lease-Ablauf
  und Purge-Schritte hätten je Schritt bis zu 24 Stunden Latenz. Der Plan ist so nicht umsetzbar.
- **Neon Free bleibt.** 100 CU-Stunden je Projekt und Monat, Scale-to-Zero nach 5 Minuten Inaktivität
  und nicht abschaltbar, Autoscaling bis 2 CU, 0,5 GB Storage. Wird das Kontingent überschritten, **suspendiert Neon die
  Compute bis zum Monatswechsel** — bestehende Verbindungen brechen ab, neue
  kommen nicht zustande. Es gibt keine Overage-Rechnung und kein Throttling, sondern einen
  Komplettausfall. Das Cron-Budget ist damit eine Verfügbarkeitsfrage, keine Kostenfrage.

### Cron-Takt (zweigeteilt, verbindlich)

Jedes Aufwecken einer schlafenden Neon-Compute kostet Cold Start plus Query plus die 5 Minuten Idle
bis zum nächsten Suspend — rund **5,5 Minuten Wachzeit je Lauf**, fast unabhängig davon, wie wenig
der Lauf zu tun hat. Entscheidend ist die Zahl der Weckvorgänge, nicht die Arbeit. Tagsüber ist die
Datenbank durch die interne Nutzung ohnehin wach; dort ist ein zusätzlicher Lauf praktisch gratis.
Nachts und am Wochenende ist der Cron der einzige Kostenträger.

Deshalb zwei Cron-Einträge statt einem:

| Fenster                        | Intervall      | Weckvorgänge     | Wachzeit/Monat |
| ------------------------------ | -------------- | ---------------- | -------------: |
| Werktags, Geschäftszeit        | **15 Minuten** | 48/Tag × 22 Tage |          ~97 h |
| Nächte, Wochenenden, Feiertage | **2 Stunden**  | 12/Tag           |          ~25 h |
| **Summe**                      |                |                  |     **~122 h** |

Bei 0,25 CU sind das rund **31 CU-Stunden** — und zwar als Obergrenze, weil die Rechnung annimmt,
dass kein Mensch die App benutzt. Es bleiben etwa **69 CU-Stunden** für den Alltagsbetrieb, also
grob 275 Wachstunden oder 12 Stunden je Werktag. Das ist für zwei bis fünf interne Nutzer reichlich.

Zum Vergleich, warum es nicht ein flaches Intervall ist: ein Cron alle fünf Minuten unterläuft das
Suspend dauerhaft und kostet ~182 CU-Stunden — das **1,8-fache** des gesamten Kontingents, und das
Kontingent wäre um den 17. des Monats leer.

### Was der Takt fachlich bedeutet

- Interner Digest: 15-Minuten-Fenster, in der Geschäftszeit exakt getroffen.
- Aufgabenreminder: ±15 Minuten in der Geschäftszeit, außerhalb bis zum nächsten Lauf. Ein Reminder
  für 03:00 erscheint am Morgen — das ist gewollt und kein Mangel.
- Kundendigest (12 h), Uploadbereinigung (24 h), Renewal-Erinnerungen (30/14/7 Tage): unberührt.
- Überfälligkeitsmarker: rein aus Querydaten, braucht keinen Cron (Ordner 20b).
- Retry mit exponentiellem Backoff: profitiert vom Abstand, statt zu leiden.
- Purge-Saga: 15 Minuten je Schritt in der Geschäftszeit; bei einem owner-ausgelösten Vorgang
  irrelevant.

### Betriebspflichten daraus

- **Intervalle als Konstanten**, nicht als Zahlen in `vercel.json` verstreut. Eine Änderung ist ein
  bewusster Schritt mit neuer Budgetrechnung.
- **Monatliche Sichtprüfung** der CU-Stunden im Neon-Dashboard, dokumentiert im Runbook aus
  Ordner 20c. Schwelle: liegt der Verbrauch am 20. des Monats über 75 CU-Stunden, wird das
  Nachtintervall gestreckt oder auf ein bezahltes Neon-Paket gewechselt — bevor die Suspendierung
  eintritt, nicht danach.
- **Storage im Blick behalten:** 0,5 GB ist die zweite Decke mit derselben Folge. Dokumente liegen
  in Vercel Blob, aber `activities`, `messages` und `outbox_jobs` wachsen dauerhaft.
- **Erledigte Outbox-Jobs werden abgeräumt** (Erfolgreiche nach 30 Tagen, dauerhaft fehlgeschlagene
  nach 180 Tagen) — sonst wächst die Queue-Tabelle ohne Grenze in ein 0,5-GB-Limit.
- **Eskalationspfad, falls es doch nicht reicht:** Neon Launch mit abschaltbarem Scale-to-Zero
  kostet bei 0,25 CU dauerhaft wach rund 19 $ im Monat. Dann geht der Takt auf fünf Minuten und die
  Zweiteilung entfällt. Das ist eine Konstantenänderung, kein Umbau.

### Function-Laufzeit

- Der konkrete `maxDuration`-Wert der ZIP-Route wird in PR 14.4 gemessen und dort eingetragen.
  Das serverseitige Zeitbudget leitet sich daraus ab und liegt darunter, damit ein Überschreiten eine
  Meldung erzeugt und keinen Abbruch mitten im Download.
- `maxDuration`, die beiden Cron-Intervalle und die Neon-Tarifentscheidung werden im PR der
  jeweiligen Einheit ausdrücklich benannt.

## Datenmodell auf Domänenebene

```text
users
  └── kanonische menschliche Identität und Stammdaten

workspace_members
  ├── user_id, active
  ├── workspace_member_roles ── roles ── role_permissions ── permissions
  ├── workspace_member_scoped_roles ── roles · customers · projects   (Ordner 07a)
  └── fachliche Zuständigkeiten / notifications / job ownership

people
  ├── preferred_locale
  └── customer_contact_assignments ── customers
                                      ├── projects ──┬── tasks / task_series
                                      │              ├── project_hour_allocations    (Ordner 20)
                                      │              ├── project_time_entries ── tasks (optional, Ordner 20)
                                      │              ├── feedback_rounds
                                      │              │   └── feedback_round_items ── files
                                      │              └── onboarding_forms            (Ordner 15)
                                      │                  ├── onboarding_form_blocks ── questionnaire_blocks (Bogenkopien)
                                      │                  ├── onboarding_group_entries / onboarding_answers
                                      │                  ├── onboarding_answer_files ── files
                                      │                  └── onboarding_form_services (Leistungs-Snapshot)
                                      ├── portal_memberships ── conversation_reads
                                      ├── conversations ── messages ── message_files
                                      ├── customer_credentials (optional je Projekt, Ordner 19)
                                      ├── customer_renewals
                                      ├── customer_tags
                                      ├── service_requests ── line_item_templates / projects (Ordner 13c)
                                      └── customer_hour_purchases                    (Ordner 20)

line_item_templates ── pflegbarer globaler Katalog
projects ── project_line_items (vollständige Template-Snapshots, Ordner 07)
questionnaire_templates ── questionnaire_template_blocks ── questionnaire_blocks (Katalog, owner_form_id IS NULL)
questionnaire_blocks ── questionnaire_fields ── questionnaire_field_choices   (+ je Element eine *_translations-Tabelle)

files ── Dateien und Links (Ordner 14); Scope hierarchisch: customer ⊃ project ⊃ feedback_round/feedback_item
activities ── Lead- und CRM-Historie
security_events ── append-only Sicherheitsprotokoll (Mitglieder, Rollen, Owner, Reveal, Purge)
outbox_jobs ── zuverlässige asynchrone Seiteneffekte
```

### Tabellennamen (verbindlich)

Kindtabellen eines Aggregats tragen den Aggregatnamen als Präfix — wie die bestehenden
`lead_activities`, `lead_categories`, `lead_submissions` und `lead_email_contacts` in
`packages/db/src/record-configuration/`. Verbindlich sind damit `customer_contact_assignments`,
`customer_credentials`, `customer_renewals`, `customer_tags`, `customer_hour_purchases`,
`project_hour_allocations` und `project_time_entries` (Ordner 20). Links liegen seit dem Neuzuschnitt
von Ordner 14 in `files`; eine Tabelle `customer_asset_links` entsteht nicht.

Präfixfrei bleiben eigenständige und querschnittliche Tabellen: `users`, `workspace_members`, `permissions`, `roles`,
`role_permissions`, `workspace_member_roles`, `workspace_member_scoped_roles`, `people`,
`customers`, `projects`, `tasks`, `task_series`, `portal_memberships`, `portal_invitations`,
`conversations`, `messages`, `message_files`, `conversation_reads`, `feedback_rounds`,
`onboarding_forms`, `files`, `activities`, `security_events`, `outbox_jobs`,
`notifications`, `line_item_templates`, `project_line_items`, `service_requests`.

`onboarding_forms` ist präfixfrei, weil der Bogen am Projekt hängt und kein Kindobjekt des
Kunden ist; seine Kindtabellen tragen das Präfix `onboarding_` (`onboarding_form_blocks`, `onboarding_answers`, …).
Die Definitionstabellen des Fragebogen-Baukastens sind fachneutral und tragen das Präfix `questionnaire_`
(`questionnaire_templates`, `questionnaire_blocks`, `questionnaire_fields`, …), weil der Baukasten außer dem
Onboarding weitere Einsatzorte bekommen soll. Entsprechend heißt die Kindtabelle der Feedbackrunden
`feedback_round_items`.

`portal_memberships` und `feedback_rounds` sind bewusst präfixfrei: sie ersetzen die früheren
`customer_portal_users` und `customer_submissions` nicht nur im Namen, sondern im Modell —
Mehrfirmen-Mitgliedschaft statt 1:1-Bindung, von uns übergebene Runde mit Entwurf bis zum Einreichen und danach
unveränderlichem Stand.

## Contracts und Fehlerverhalten

- Exportierte String-Unions als Const-Objekt plus abgeleitetem Typ.
- Bearbeitbare DTOs tragen `version`; veraltete Writes liefern 409 mit aktuellem Stand.
- Commands liefern Result-Unions. Routes mappen zentral auf 400/401/403/404/409/422/500.
- Fremde Portalressourcen antworten 404.
- Mutationen verlangen einen Idempotenzschlüssel, wenn Wiederholung realistisch ist.
- Keine Business-Logik in Route- oder UI-Dateien.

## Wiederverwendete Muster

Nichts davon wird neu erfunden. Vor jedem neuen Baustein wird hier geprüft, ob es die Sache schon
fertig und getestet gibt — der Leads-Bereich deckt den Großteil ab.

| Baustein              | Quelle                                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Tabellendefinition    | `packages/db/src/record-configuration/leads.ts`                                                                                   |
| Migrationen           | `packages/db/migrations/0020_*.sql` + `packages/db/scripts/run-migrations.ts`                                                     |
| Enums / Const-Objekte | `packages/common/src/constants/contact/contact-lead-statuses.ts`                                                                  |
| Fehlercodes           | `packages/common/src/constants/leads/errors/lead-error-codes.ts`                                                                  |
| Kategorien-Tabelle    | `packages/db/src/record-configuration/lead-categories.ts` (wird **mitgenutzt**, nicht kopiert)                                    |
| Activity-Service      | `apps/workspace/src/server/shared/services/activity-service.ts`                                                                   |
| Schreibpfad           | `apps/workspace/src/server/workspace/leads/command-handler/update-lead.command-handler.ts` + `app/api/workspace/leads/route.ts`   |
| Ausblenden per Filter | `apps/workspace/src/server/workspace/leads/query-handler/lead-filter.query-handler.ts`                                            |
| Listen-UI             | `apps/workspace/src/components/workspace/leads/table/**`                                                                          |
| URL-State             | `apps/workspace/src/common/constants/leads/list/lead-list-query-params.ts`                                                        |
| Create/Edit-Dialog    | `apps/workspace/src/components/workspace/leads/form/lead-form-dialog/**`                                                          |
| Detail-Panel          | `apps/workspace/src/components/workspace/leads/detail/lead-detail-panel/**`                                                       |
| Badges                | `apps/workspace/src/components/workspace/leads/shared/{lead-category-badge,lead-source-badge}/**`                                 |
| Empty-State           | `apps/workspace/src/components/workspace/leads/table/leads-empty-state/**`                                                        |
| Upload-Route          | `apps/workspace/src/app/api/workspace/leads/import/route.ts`                                                                      |
| Bulk-Aktionen         | `apps/workspace/src/app/api/workspace/leads/bulk/route.ts` + `components/.../table/bulk/**`                                       |
| Seed-Skript           | `packages/db/scripts/seed-leads-fixture.ts` (Vorlage für `db:seed:crm`)                                                           |
| Smoke-Test            | `packages/db/scripts/smoke-test.ts`                                                                                               |
| ZIP                   | `apps/web/src/client/linkedin-post/services/linkedin-post-zip-download-service.ts`                                                |
| HMAC / Token          | `apps/web/src/server/linkedin-post/services/usage-limit/linkedin-post-generator-usage-key-service.ts`                             |
| DB-Rate-Limit         | `packages/db/src/linkedin-post/reserve-linkedin-post-generator-usage-limit.ts`                                                    |
| Mail                  | `apps/web/src/server/services/mail/**`                                                                                            |
| Portal-Actor / Gates  | `apps/workspace/src/server/portal/auth/**` (ab Ordner 12a; Vorlage: `lib/auth/{workspace-authentication,permissions,api}.ts`)     |
| Portal-Zugriffsfilter | `apps/workspace/src/server/portal/shared/{portal-access-condition,portal-can-on}.ts` (ab 12a; Vorlage: `crm-access-condition.ts`) |
| Portal-Navigation     | `apps/workspace/src/common/constants/portal/portal-nav-items.ts` (ab 12a; Vorlage: `workspace-sidebar-items.ts`)                  |
| Portal-Widgets        | `apps/workspace/src/common/constants/portal/portal-widget-layout.ts` + `Widget`/`WidgetGrid` aus `@invessiv/ui` (ab 13)           |
| Hoch/Runter-Sortieren | `packages/common/src/patterns/collections/ordered-list.ts` (ab Task 63; genutzt von `project-process-plan.ts`)                    |

Geteilte Listenbausteine wandern erst bei **tatsächlicher** Wiederverwendung nach
`components/workspace/shared/` — nicht vorsorglich. Der Umzug ist risikoarm, solange es genau einen
Aufrufer gibt; der Nachweis sind unveränderte, grüne Bestandstests.

**Ablage geteilter UI-Bausteine (13.09.2026, mit dem Nutzer abgestimmt):** Hybrid. App-neutrale Grundbausteine (Dialog,
Bestätigungsdialog, Seitenpanel, Detail-Sektion, Definitionsliste, Empty-State, Badge, Formularfeld) gehören
nach `packages/ui`; URL- oder Dictionary-gebundene Teile (Pagination, Sortierung, Selection, Suche, Facettenfilter,
Timeline) nach `components/workspace/shared/`. Der Umzug erfolgt als eigener Refactoring-Ordner 03d vor Ordner 04 und
ersetzt die Zielentscheidung „nicht `packages/ui`" aus Task 02a. **Ergänzt 14.09.2026 (mit dem Nutzer abgestimmt):**
Button und Formularbausteine ziehen aus dem Workspace ebenfalls nach `packages/ui`; Task 02e (Ordner 03d) übernimmt
auch den Listenumzug aus Task 02a und liefert alles in kleinen Review-Schritten mit je höchstens zwei Bausteinen. Die
Schritte sind in neun Umsetzungstasks gebündelt, jeder als eigenes Changeset mit Ziel 20–30 und höchstens 50 Dateien.
`apps/web` bleibt in Ordner 03d vollständig unangetastet. Technische Web-Migration und bewusste visuelle Anpassung an
die geteilten Button- und Formularbausteine erfolgen gemeinsam erst nach dem vollständigen CRM-Umbau als letzte
Merge-Einheit 23 (Task 39) in einem eigenständigen Web-PR.

## Vor dem ersten echten Kunden (verbindlich)

Kein Code, aber blockierend, sobald ein Kunde Ordner 12b erreicht:

- **Clerk auf „Restricted"** stellen. `proxy.ts` lässt `/sign-up(.*)` öffentlich durch — offen
  gelassen kann jeder ein Konto anlegen. Danach entstehen **alle** Konten über eine Einladung:
  Portalkontakte über den Token-Flow aus Ordner 12b, interne Mitglieder über eine Einladung im
  Clerk-Dashboard.
- **Schlüsselring für die Zugangsdaten** (`CRM_CREDENTIALS_KEYRING`) zusätzlich offline im eigenen Passwortmanager
  sichern, **bevor** der erste Datensatz entsteht. Der Plan kann Schlüssel rotieren, aber nicht verlieren: eine geleerte
  Vercel-Env macht alle Zugangsdaten dauerhaft unlesbar.
- **`PORTAL_DIGEST_WINDOW_HOURS`** und die Absenderadresse für Systemmails in allen
  Deployment-Umgebungen gesetzt und in `.env.example` dokumentiert.
- **`apps/workspace/vercel.json`** liegt am Root Directory des Vercel-Projekts — sonst läuft der
  Outbox-Cron aus Ordner 20c nie an, und Reminder, Digests und Aufräumjobs bleiben stumm.
- **DSGVO-Grundlagen**: Auskunfts- und Löschkonzept, Löschfristen, Datenexport. Das passiert **in**
  diesem Plan (Ordner 21), nicht danach.
- **Backup nachgewiesen wiederhergestellt** (vorgezogen in Ordner 20-0), nicht nur eingerichtet.

## Migrationen

- Nummer zur Umsetzung als höchste vorhandene Nummer plus eins bestimmen.
- Standardablauf für Datenumzüge: Expand → Dual-Write → Backfill → Read-Cutover → späterer Cleanup.
- **Ausnahme Activity-Umzug (Ordner 02):** direkter Umzug. Die Migration legt `activities` an,
  übernimmt `lead_activities` mit derselben ID und bricht bei Abweichung ab; ab dem Deploy lesen und
  schreiben alle Pfade nur `activities`. Begründung: geringer Wert der Bestandsdaten und betrieblich
  zugesichert keine Activity-Writes zwischen Migration und Deploy. Folge: Einträge zwischen Deploy und
  einem Revert sieht die alte Version nicht — bewusst akzeptiert.
- **Ausnahme Legacy-Spalten `workspace_members` (Ordner 03):** `clerk_user_id`, `email`, `role` und
  `credentials_access` werden direkt entfernt. Begründung: Die Tabelle ist leer, keine App-Version liest sie, und ein
  Preflight bricht die Migration bei vorhandenen Daten vor der ersten Änderung ab. Ordner 03a entfällt dadurch.
- Ein Backfill erhält eine neue registrierte Migration oder einen separat versionierten Job. Eine
  bereits in `schema_migrations` gespeicherte Datei wird niemals verändert.
- Jede Merge-Einheit bleibt kompatibel zur unmittelbar vorherigen App-Version.
- Denormalisierte Kundenbezüge erhalten zusammengesetzte Constraints oder werden abgeleitet.
- Blob-Löschungen sind nie Teil einer DB-Transaktion. Purges laufen als idempotente Saga und
  entfernen DB-Zuordnungen erst nach erfolgreicher Storage-Bereinigung.

## Merge-Einheiten

| #    | Status       | Ordner                                   | Nach dem Merge vollständig nutzbar                                                                                                                                                                                           |       Dateien |  Aufwand |
| ---- | ------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------: | -------: |
| 01   | gemerged     | `01-kernschema-und-contracts`            | Additives Kunden-/Personen-Kernschema ist unsichtbar deployt; Leads unverändert                                                                                                                                              |         50–80 |   3–4 T. |
| 02   | gemerged     | `02-activity-migration`                  | Bestehende Lead-Timeline arbeitet verlustfrei auf dem neuen Modell                                                                                                                                                           |         40–70 |   3–4 T. |
| 03   | gemerged     | `03-mitglieder-und-auth`                 | Persistierte User, Permission-Katalog, Bereichs-Gates und fail-closed Auth                                                                                                                                                   |        80–120 |   4–5 T. |
| 03b  | gemerged     | `03b-mitglieder-und-rollenverwaltung`    | Mitglieder, Rollen und Owner-Flow verwaltbar; Aktionen permissionabhängig                                                                                                                                                    |       100–120 |   3–4 T. |
| 03c  | gemerged     | `03c-uebergabe-und-deaktivierung`        | Mitglieder-Lifecycle mit Owner- und Zuständigkeitssperre                                                                                                                                                                     |         30–50 |   1–2 T. |
| 03d  | gemerged     | `03d-geteilte-ui-bausteine`              | Dialog-, Panel- und Listenbausteine geteilt (`packages/ui` + workspace/shared)                                                                                                                                               |       145–165 |   4–5 T. |
| 04   | gemerged     | `04-personen-und-kundenakte`             | Kunden samt Pflichtkontakt, Owner, Archiv und Detail vollständig nutzbar                                                                                                                                                     |        80–100 |   4–5 T. |
| 05   | im Review    | `05-kundenliste-und-zuweisung`           | Paginierte Kundenliste mit Statusbadge und Statuspflege im Kundenformular                                                                                                                                                    |         40–70 |   2–3 T. |
| 06   | im Review    | `06-lead-konvertierung`                  | Leads können sicher direkt als neue CRM-Kunden angelegt werden                                                                                                                                                               |         40–70 |   2–3 T. |
| 06b  | läuft        | `06b-mitarbeiter-cockpit`                | Kundenansicht aus Kundenliste und -formular, Dashboard-Detailpfad vorbereitet                                                                                                                                                |         35–60 |   2–3 T. |
| 07   | läuft        | `07-projekte`                            | Projekte, Templatekatalog, Projektleistungen und berechnete Werte nutzbar                                                                                                                                                    |        50–100 |  7–10 T. |
| 07a  | läuft        | `07a-zugriffsbereiche-fundament`         | Gebundene Rollen in DB, Actor und API unsichtbar und wirkungslos deployt                                                                                                                                                     |         60–90 |     3 T. |
| 07b  | im Review    | `07b-zugriffsfilter-kunden-und-projekte` | Alle Kunden- und Projektpfade filtern über `accessScope`; Negativtests                                                                                                                                                       |        60–100 |   3–4 T. |
| 07c  | offen        | `07c-zugriffsverwaltung-ui`              | Zugriffe je Kunde/Projekt in Settings und Kundenakte konfigurierbar                                                                                                                                                          |         50–80 |   2–3 T. |
| 08   | läuft        | `08-aufgaben`                            | Projektaufgaben im Cockpit, globale Übersicht und Dashboard-Block nutzbar                                                                                                                                                    |       120–180 |   4–5 T. |
| 12a  | offen        | `12a-portal-fundament`                   | Portal-Schema, Actor, Gates, Zugriffshelfer, Shell und Flag unsichtbar deployt                                                                                                                                               |         60–80 |   3–4 T. |
| 12b  | läuft        | `12b-portal-zugang`                      | Einladung, Rollen je Kontakt, Widerruf und Mehrfirmenwechsel sicher nutzbar                                                                                                                                                  |         60–80 |   3–4 T. |
| 13   | gemerged     | `13-portal-dashboard`                    | Widget-Dashboard mit Projekten, beiden Aufgabenseiten und Owner-Portalsicht                                                                                                                                                  |          ≈276 |   5–7 T. |
| 13a  | läuft        | `13a-kundenchat`                         | Kundenchat im CRM-Cockpit, Posteingang und Portal bidirektional nutzbar                                                                                                                                                      |       110–140 |   5–6 T. |
| 13c  | läuft        | `13c-portal-leistungsanfragen`           | Leistungsarten mit Stunden-/Runden-Automatik, Anfragen intern (Eingang, Annahme mit Projekt und Vorlage), preisfreie Anfrage im Portal; Task 74/75 im Review auf `feat/crm-leistungsanfragen-1-katalog`, Task 76 offen       |         ≈ 220 |  9–12 T. |
| 13d  | offen        | `13d-leistungen-am-kunden`               | Leistungen gehören zum Kunden und höchstens zu einem Projekt: Wartung, freie Stunden und Workshops ohne Projekt; zwei Teil-PRs (13d.1 Fundament, 13d.2 Cockpit)                                                              |        90–110 |   4–6 T. |
| 14   | läuft        | `14-dateien`                             | Dateien, Links, ZIP, Portal-Dateien, Chat-Anhänge; sechs Teil-PRs (14.1–14.6), 14.1/14.3/14.4 gemerged, 14.2, 14.5 und 14.6 im Review                                                                                        |       290–425 | 12–16 T. |
| 15   | auf `master` | `15-onboarding`                          | Onboarding-Baukasten (Katalog, Vorlagen), Bogen je Projekt, Portal-Formular, Prüfung, Nachforderung, Termin, Abschluss; 15.1–15.6 gemergt, 15.7/15.8 direkt committet; Review-Nacharbeiten auf `fix/crm-onboarding-cr-fixes` |       495–675 | 16–21 T. |
| 16   | läuft        | `16-feedbackrunden`                      | Rundenschritte, Übergabe, Feedback-Punkte, Bearbeitung, Abnahme und Eingang; sechs Teil-PRs (16.1–16.6), 16.1 gemerged, 16.2 läuft, 16.6 im Review                                                                           |       315–430 | 13–16 T. |
| 19   | läuft        | `19-credentials`                         | Verschlüsselte Zugangsdaten je Kunde/Projekt mit Security-Audit, im Portal freigebbar, pflegbar und aufdeckbar; zwei Teil-PRs (19.1 intern, 19.2 Portal)                                                                     |       100–140 |   6–8 T. |
| 20   | läuft        | `20-stunden-und-history`                 | Stunden gutschreiben, Projekten zuweisen, Zeit buchen, im Portal sichtbar; drei Teil-PRs (20.1 Kontingent, 20.2 Buchungen, 20.3 Portal)                                                                                      |       180–225 |   7–9 T. |
| 20-0 | offen        | `20-0-kundendaten-backup`                | Vollständiger Restore aus DB, Blobs, Code/Migrationen und getrenntem Schlüsseltresor auf Neon Free                                                                                                                           | nach Inventar |   3–5 T. |
| 20a  | offen        | `20a-kundenzustaendigkeit`               | Kundenverantwortung ist auswählbar, sichtbar und versioniert änderbar                                                                                                                                                        |         25–45 |   1–2 T. |
| 20b  | offen        | `20b-aufgabenserien-und-reminder`        | Wiederholungen, Fälligkeit und Überfälligkeit zuverlässig aktiv                                                                                                                                                              |         50–90 |   3–4 T. |
| 20c  | offen        | `20c-jobs-und-benachrichtigungen`        | Outbox-Runner, Glocke, Retry und kritische Fehlerbenachrichtigung aktiv                                                                                                                                                      |        70–100 |   4–5 T. |
| 20d  | offen        | `20d-renewals`                           | Renewal-Verwaltung und 30/14/7-Erinnerungen vollständig nutzbar                                                                                                                                                              |         40–70 |   2–3 T. |
| 20e  | offen        | `20e-kundenverlauf`                      | Konsolidierte interne Timeline mit Feldänderungen und Notizen in der Kundenakte (Skizze, aus Ordner 20 ausgelagert)                                                                                                          |         40–60 |   2–3 T. |
| 21   | offen        | `21-datenschutz-backup-rollout`          | Export, Owner-Purge, Backup/Restore und Produktivabnahme nachgewiesen                                                                                                                                                        |        60–100 |   4–5 T. |
| 22   | offen        | `22-activity-cleanup`                    | `lead_activities` abgebaut, genau eine Activity-Tabelle                                                                                                                                                                      |          5–15 |     1 T. |
| 22a  | offen        | `22a-kundenorganisation-und-uebergabe`   | Suche, Filter, Tags und globale Zuständigkeitsübergabe vollständig nutzbar                                                                                                                                                   |        70–110 |   4–6 T. |
| 23   | offen        | `23-web-ui-abschluss`                    | Website nutzt geteilte Buttons/Formulare in bewusster Web-Ausprägung                                                                                                                                                         |         35–55 |   3–4 T. |
| 24   | offen        | `24-zustaendigkeitszugriff-absicherung`  | Owner-Wechsel und Übergaben verhindern Zuständigkeiten ohne wirksamen Zugriff                                                                                                                                                |         40–70 |   2–3 T. |
| 28   | läuft        | `28-feedback-rueckfragen`                | Rückfragen je Feedbackpunkt, „Noch offen“ und interne Ergebnishistorie; 28.1 (Task 78) umgesetzt, 28.2 (Task 79) und 28.3 (Task 80) im Review                                                                                |       150–190 |   6–9 T. |
| 31   | offen        | `31-portal-hinweise`                     | Portal-Hinweise für alle Kunden oder einen Kunden als Dashboard-Widget, nur bei aktivem Hinweis sichtbar; zwei Teil-PRs (31.1 Text mit Task 81, 31.2 Screenshot mit Task 82)                                                 |       110–140 |   3–4 T. |
| 32   | gemerged     | `32-onboarding-export`                   | Onboardingbogen in jedem Status als ZIP exportierbar (`onboarding.json` mit allen Fragen + `files/`), als Grundlage für ein KI-Projektbriefing; aus `feat/onboarding-export` in `master` gemerged am 31.10.2026              |          ≈ 55 |   1–2 T. |
| 33   | im Review    | `33-cockpit-ux`                          | Kunden-Cockpit neu geordnet: Projektarbeit in Bereichs-Reitern nach Nutzungshäufigkeit, Kundenspalte als Karten mit Kurzstatus, ein CTA-Stil, „Offenes Feedback“ als echte Kennzahl mit eigener Leseabfrage                  |         75–90 |   3–4 T. |

Statuswerte: `offen` → `läuft` → `im Review` → `gemerged`. Beim Merge werden die Tabelle und der
Status in der Ordner-README gemeinsam aktualisiert.

Die Dateizahlen sind Review-Schätzungen, keine Zielvorgabe zum künstlichen Aufteilen von Dateien.
Liegt die tatsächliche Änderung unter 50 Dateien und ist fachlich vollständig, bleibt sie ein eigener
mergebarer Ordner. Zusammenlegen allein zum Erreichen des Zielkorridors ist nicht erlaubt.

## Bewusst nicht enthalten

- Mandantenfähigkeit, CSV-Kundenimport, Kundenzusammenführung.
- Rechnungen, Zahlungen, Lexware oder rechtsverbindliche Zeiterfassung. Auch das **Angebot selbst**
  bleibt in Lexware: kein Angebotsobjekt im CRM, keine Mahnstufe, keine Teilzahlung, keine Steuer-
  oder Summenrechnung. Eine Lexware-Schnittstelle ist nach Version 1 möglich.
- Rabatt-Regel-Engine für Leistungskombinationen. Wartung + SEO bleibt ein eigenes Template.
- Eigene Terminverwaltung mit Verfügbarkeiten, Absagen und Kalendersynchronisation.
- Freies CRM-Mailmodul, Mail-Eingang, Trackingpixel.
- Dateiordner, Dateiversionen, Bildannotation, Kommentare pro Datei, serverseitige Bild- oder
  Videokonvertierung. Bilder, Video und Schriften als Upload sind seit Ordner 14 enthalten.
- Malware-Scanner und TOTP. Die Credential-Freigabe im Portal ist seit dem Neuzuschnitt vom 06.10.2026 Teil von
  Ordner 19.
- Frei konfigurierbare Workflows oder Aufgabenhierarchien.
- Attributbasierte Regeln, explizite Deny-Regeln und Enterprise-IdP-/SCIM-Synchronisation. Die Zugriffsbereiche aus
  Ordner 07a–07c sind keine Attributregeln, sondern gebundene Rollenzuweisungen.

Der frühere detaillierte Plan für freies CRM-Mail-Senden bleibt unter
`zurueckgestellt/31-mail-senden.md` erhalten. Er ist keine Version-1-Merge-Einheit und darf erst
nach einer neuen Scope-Entscheidung umgesetzt werden.

Die Kopplung „Write-Permission setzt zugehöriges Read voraus" für Custom-Rollen ist als
`zurueckgestellt/48-rbac-permission-praerequisiten.md` dokumentiert. Niedrigste Priorität,
analog zu Task 31 erst nach den aktiven Merge-Einheiten. Der Leads-Bereich ist darin bewusst
ausgeklammert und braucht vorher eine eigene, saubere Überarbeitung seines Rechtemodells —
ebenfalls ganz am Ende des Plans, nicht vorgezogen.

## Qualitäts-Gates

- Pro Einheit fokussierte Unit-/Integration-/E2E-Tests und dokumentierter Rollback.
- Vor Merge: `pnpm -r lint`, `pnpm -r typecheck`, `pnpm -r test`, relevante DB-Smokes und
  `pnpm --filter @invessiv/workspace build`.
- Bei Web-App-Änderungen zusätzlich `pnpm --filter @invessiv/web build`.
- Portalgrenzen, Credential-Reveal, Purge, Activity-Übernahme und Restore benötigen negative Tests.
