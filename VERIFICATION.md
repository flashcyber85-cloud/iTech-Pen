# Verification 0.85.1

Checked by script on the real rendering code (`renderAdmin`, screen and Word variants, Arabic and French): for each of the 16 types of «other documents» and each of their fields (88 fields × 2 languages × screen / Word), turning on the field's bold button adds bold to the document (352 checks, all pass); no invisible marker characters are left in the output; and with nothing bold, the output (screen and Word, 4 page designs, with some fields empty) and the default text box are identical to version 0.85.0 for single-line values.
NOT checked: the app itself in a browser or the Tauri build (no npm packages offline); the look of the bold text in Word and in a printed PDF, only the generated HTML.

---

# Verification 0.85.0

Checked in the browser (mock server switched off so the last-sync time could be aged): 1 day → no banner; 3 days → banner + ring 3/6; 5 days → amber ring 5/6 and amber ☁; 8 days → red 6/6 and red ☁; the dialog shows the ring and the «open Supabase site» button, which opens a new tab (the sandbox blocks supabase.com so the page itself was not loaded); tsc clean.
NOT checked: the new Rust command `open_url` (src-tauri/src/lib.rs) was never compiled — no crates available offline — so the desktop build may need a small fix; the button falls back to window.open if the command fails. Whether merely opening the Supabase site counts as database activity for the 7-day rule is unknown: the ring resets on a successful sync from the app, not on visiting the site.

---

# Verification 0.84.0

Checked (local MOCK of Supabase, not the real service): after turning encryption on, the mock's stored rows no longer contain the document name or list contents (only envelopes + the `__enc` marker); a second device asks for the passphrase after sign-in, rejects a wrong one, accepts the right one and then shows the document and lists; an edit made on that device arrives encrypted and is readable on the first device; turning encryption off re-uploads plain data and removes the marker; tsc clean; no console errors.
NOT checked: the real Supabase server; the Tauri build; a device left signed in while encryption is turned on elsewhere (it should show an error until the passphrase is entered — only the code path exists); performance with many large documents (PBKDF2 takes about a second on a phone); the encryption design has not been reviewed by a security specialist. Old plain rows are overwritten when encryption is enabled, but the project's database backups (if any) may still contain the earlier plain copies.

---

# Verification 0.83.0

Checked (against a LOCAL MOCK of the Supabase API written by me, not the real service): sign-up, wrong password message, password mismatch message, sign-in on a second browser profile, lists (e.g. ownWordings) arriving on the second device, a document created on device A appearing on device B, moving a document to the bin on A reaching B (needed a fix: such actions do not change `updated`, so each device now keeps its own change stamps), offline icon ☁✕ when the network is off, «sign out and wipe this device», window look (dark); tsc clean; no console errors.
NOT checked: the real Supabase server was never reached from my sandbox (no Internet), so the exact server URL (read from a screenshot), the key, the SQL tables/RLS, and the «Confirm email» setting are untested; password reset by e-mail is not implemented (reset in the Supabase dashboard → Authentication → Users, or change it inside the app); restoring a backup merges with the cloud copy; permanent deletion tombstones, images/logos > prefs limits, large accounts, Tauri build and phone were not tested. A free Supabase project pauses after 1 week without activity.

---

# Verification 0.82.0

Checked: Chakouri sample exported to .docx; the XML now has the frame on every table (tblBorders single on the 4 sides), the nested name-frame table is 4702 instead of 4747 twips wide with all four sides, both cells of each shared edge agree; LibreOffice renders 2 pages, name frame closed on all four sides, totals block closed at the bottom; tsc clean; no console errors.
Not checked: real Microsoft Word — the missing lines in the user's screenshot did not appear in LibreOffice even before the change, so the fix is based on how Word resolves borders (cell vs neighbour vs table, nested table clipping) and is NOT confirmed there. Other problems the user mentioned without showing them could not be identified from the screenshot. The same border resolution runs for every table exported to Word (other invoices/documents) and was only looked at on the Chakouri invoice.

---

# Verification 0.81.0

Checked (headless Chromium, request letter): the card shows the subject «طلب توظيف في منصب متصرف إداري» under the name; ✎ opens a prompt prefilled with the current title; the new title appears on the card; it survives editing the document afterwards; an empty title returns to the written name; no console errors; tsc clean.
Not checked: the subject line for the other kinds (honor, sale, other documents, payslip, invoice, CV) on real data — written from the data model and only type-checked; a request of type «مسابقة» (the type selector was not reachable in my test); the phone layout; Tauri build; backup export/import of the new `docTitle` field (it lives inside the document content like tags and pins).

---

# Verification 0.80.0

Checked (headless Chromium, screenshots of the home page): Neon dark and light at 1300 px, dark at 390 px (2-column tiles, rail labels wrap, no label wider than its button); no console errors; tsc clean. iTech Pen theme (the former Silver & cyan; default style, checked on a fresh browser profile → chrome/dark, listed first and marked current in the picker, a saved «studio» choice is kept; colours sampled from the logo file): dark and light at 1300 px, dark at 390 px, no label wider than its button, no console errors.
Not checked: Silver & cyan and Neon on the editor and inner pages, the real phone, Tauri build.

---

# Verification 0.79.0

Checked (headless Chromium, screenshots): Ocean glass at 390 px and 1300 px — no menu label wider than its button, the long label wraps on two lines; the new Pistachio night theme in dark and light at 1300 px and dark at 390 px, home page renders, no console errors; tsc clean.
Not checked: the new theme on the editor pages and every inner page, the real phone, the Slate mist wrapping visually (same rule as Ocean), Tauri build. Note: on a 390 px screen Ocean glass still leaves little room for the page content next to the side menu (pre-existing layout).

---

# Verification 0.78.0

Checked (headless Chromium, dark theme, Chakouri invoice): the slider changes the window background alpha 0.85 → 0.30, the value is saved and kept after switching group; dragging by the title bar moves the window; the 👁 button hides the form and the symbol window and shows the preview full screen (1300×900); Esc and the return button restore the editor; no console errors; tsc clean.
Not checked: the other themes one by one (the alpha is computed from each theme's card colour with color-mix), phones/touch, other document kinds, Tauri build.

---

# Verification 0.77.0

Checked (headless Chromium, Chakouri invoice): the Ω button exists; clicking € inserts at the cursor position (AB|CD → AB€CD); a second symbol is inserted with the window still open; group switch (Greek) works; «recent» list fills; typing U+2713 + Enter inserts ✓; ✕ closes; no console errors; tsc clean.
Not checked: the other document kinds one by one (the button is in the shared top bar), phones/touch, the glyph look of rare symbols on the user's fonts (some may show as empty boxes if the system font lacks them), Tauri build.

---

# Verification 0.76.0

Checked: Chakouri invoice (real sample data) exported to .docx and opened with LibreOffice: 2 pages, B/C and B/L cells merged per page part, same split as the preview, all text in Arial, tsc clean, no console errors.
Not checked: real Microsoft Word (only LibreOffice), exact row heights in Word (the user's photo showed taller rows; not reproduced here), Tauri build.

---

# Verification 0.75.0

Checked (headless Chromium, Chakouri invoice with two lines): typing «ya», ↓ ↓ highlights YAHOURT, Enter fills it and focuses the quantity; typing 240 and Enter lands in the next line's designation; typing PAIN and Enter fills it and goes to its quantity; Enter in the last line's quantity moves on to the price as before; no console errors; tsc clean.
Not checked: ordinary invoices with the keyboard, the «add new product» row with Enter (it opens the price form), phone keyboards (Enter key action), Tauri build.

---

# Verification 0.74.0

Checked (headless Chromium, Chakouri invoice): choosing a product puts the focus in the quantity box; adding a new product (after its price form) does the same; typing 12 replaces the old quantity; no console errors; tsc clean.
Not checked: ordinary invoices (same code, quantity field not clicked), phone keyboard behaviour, typing a designation by hand without choosing a suggestion (nothing jumps then), Tauri build.

---

# Verification 0.73.0

Checked (headless Chromium): a listed product without a price leaves the price box editable; after giving it a price with ✎ and choosing it the box is filled and read-only; an unlisted designation leaves it editable; adding a new product asks for the price once, stores it and locks the row; no console errors; tsc clean.
Not checked: an old invoice whose line price differs from the registered price (the box is locked until the product is edited or the designation changed), pasted lines, phone, Tauri build.

---

# Verification 0.72.0

Checked (headless Chromium with an en-US locale, where the native picker shows mm/dd/yyyy): typing 25122026 gives 25/12/2026 and the days calculator follows; 31/02 is flagged invalid and not stored; in the Chakouri editor typing 05102025 stores 2025-10-05 and the preview shows 05/10/2025; no console errors; tsc clean.
Not checked: the 📅 calendar button inside the Tauri window, date fields inside other documents beyond the ones above (they already used a text box), Tauri build.

---

# Verification 0.71.0

Checked (headless Chromium): from 18/12/2026, 30 days counting the first day ends on Saturday 16/01/2027 and work resumes on Sunday 17/01/2027; without counting the first day it ends 17/01/2027; 7 days ends Friday 25/12/2026; between 01/12/2026 and 18/12/2026 gives 18 days (first day counted); the card renders on the home page; no console errors; tsc clean.
Not checked: weekday names in French and English, the card on a phone, leap-year and time-zone edge cases beyond the dates above, Tauri build.

---

# Verification 0.70.0

Checked (headless Chromium): ✎ on a product opens name + price; saving 25.00 shows it next to the product; with quantity 240 typed, choosing the product fills the designation and the price box and the preview line shows 6000; no console errors; tsc clean.
Not checked: renaming a product that already has a price, deleting a priced product, backup export/import of prices, phone keyboard, Tauri build.

---

# Verification 0.69.0

Checked (headless Chromium at phone width, touch enabled): typing a new product shows the add button right under the field, the box is aligned with the field, tapping the button saves the product at the top of the list and the button disappears; leaving the field does not add anything; no console errors; tsc clean.
Not checked: a real phone with the on-screen keyboard and pinch zoom, Tauri build.

---

# Verification 0.68.0

Checked (headless Chromium, esbuild bundle): Chakouri designation box finds a seeded product, ✎ renames it, ✕ asks first (cancel keeps it, confirm removes it); an ordinary invoice shows 9 category chips, the school-supplies chip lists school items, picking one fills the line and none of the Chakouri products appear; no console errors; tsc clean.
Not checked: Arabic wording of the built-in items one by one, the chips on a phone, backup export/import of the edited list, Tauri build.

---

# Verification 0.67.0

Checked (headless Chromium, esbuild bundle): typing two designations saves them once each; typing «ya» shows «YAHOURT 125g», choosing it fills the box and the preview; no console errors; tsc clean.
Not checked: suggestions on a phone keyboard, deleting a suggestion with ✕, backup export/import of the list, designations pasted in bulk (they are not added to the list), Tauri build.

---

# Verification 0.66.0

Checked (headless Chromium, esbuild bundle): the 5 new templates render with the title in the middle; the Word export of the «بروفورما» template (LibreOffice) keeps the order header, client, title, table; no console errors; tsc clean.
Not checked: Microsoft Word itself. In the Word export the title frame becomes a full-width grey bar (the shadow, rounded corners and 52% width are preview/print only). Multi-page invoices with the new templates, Tauri build.

---

# Verification 0.65.2

Checked (headless Chromium, esbuild bundle): the new menu page lists 2 companies and a doctor file; deleting asks for confirmation, cancelling keeps it, confirming removes it; editing a doctor file's address saves; no console errors; tsc clean.
Not checked: adding a new company from the page's form, the page on a phone, deletion confirm inside the documents (same code, not clicked), Tauri build.

---

# Verification 0.63.0

Checked (headless Chromium, esbuild bundle): in the doctor work certificate the doctor party shows «ملف الطبيب»; saving two doctors gives two chips, choosing fills the doctor name, deleting removes one; the clients book is untouched; no console errors; tsc clean.
Not checked: other document types one by one, backup export/import of role files, the fields outside the party card (e.g. the doctor's workplace line) are not saved in the file, Tauri build.

---

# Verification 0.62.0

Checked (headless Chromium, esbuild bundle): saving two companies gives two chips, choosing one fills company/RC into the form and the preview, deleting one removes it; no console errors; tsc clean.
Not checked: backup export/import of the list, logo/seal switching between companies, existing single profile migration on a real old install, Tauri build.

---

# Verification 0.61.0

Checked (headless Chromium, esbuild bundle): in the Chakouri invoice the RC title switch makes only the title bold, the content switch makes only the value bold, independently; no console errors; tsc clean.
Not checked: every labelled field one by one, Word export of the new bold runs, Microsoft Word, Tauri build, printing.

---

# Verification 0.60.3

Checked: preview of the Chakouri sample (64 lines) closes the table on page 1 and reopens it on page 2 with the same B/C and B/L labels; Word export converted with LibreOffice gives 2 pages with the same split, TVA `---`, totals and words; tsc clean.
Not checked: Microsoft Word itself (page breaks are computed from row heights with a ~4.5% margin, real Word may differ slightly), Tauri build, printing.

---

# Verification 0.60.0 (doctor work certificate)

Checked (Chromium, esbuild bundle): the type appears in Other documents; Arabic and French texts render from the fields (doctor line, employee, job + workplace, dates, duties, signature "الطبيب / Le docteur" with cachet), no console errors; `tsc` clean except missing-dependency errors of the sandbox.

Not checked: Word export and PDF of this type (same engine as the other certificates), female forms of every sentence, printing, `tauri build`.

---

# Verification 0.59.0 (Chakouri invoice)

Checked (Chromium, esbuild bundle, real `docx` library, LibreOffice): the sample's 64 lines in 5 B/C / 16 B/L were entered through the editor and the total is 474 115.00, equal to the sample; preview and exported .docx (2 pages, merged B/C and B/L cells, TVA ---, words) look like the supplied file; duplicate / add / delete / move at each level, live subtotals, switching to a plain invoice and back, Arabic layout, no console errors; `tsc` clean except missing-dependency errors in the sandbox.

Not checked: the .docx opened in Microsoft Word itself (only LibreOffice), column header repeating on page 2, the Tauri/SQLite save path, phones/narrow screens, `tauri build`.

---

# Verification status (0.58.0: delete all data)

Checked in headless Chromium (web build) with seeded data: refused without the tick box and with a wrong code / wrong word; with the right code (lock on) or word (lock off) the document store, contacts and prices were emptied and only lock code, style and settings remained. Not checked: the installed Tauri app (SQLite deletion goes through delete_resume for each document), data in other browser profiles.

---

# Verification status (0.57.3: glass frames for service prices)

Checked with screenshots of the prices card in the Studio (dark), Lagoon and Mist styles; no console errors. Not checked: edit mode look, other styles, phone screens, the installed Tauri app.

---

# Verification status (0.57.2: Word export)

Checked by exporting real .docx files from the web build (docx library), converting them with LibreOffice and comparing the pages with the on-screen preview: written request (Arabic and French), honour declaration, sale declaration, other documents, payslip, invoice, CV. Centring and first-line indent now match. Remaining small differences seen: fonts (the test machine lacks the document fonts) and slightly tighter table row heights. Not checked in Microsoft Word itself, only LibreOffice.

---

# Verification status (0.57.1: horizontal request-type groups)

Checked in headless Chromium (web build): 17 group buttons in a row, the first opens by default, pressing another switches the shown types, picking a type updates the request and keeps the group open; no console errors. Not checked: French/English lists, narrow phone screens, the installed Tauri app.

---

# Verification status (0.57.0: Onyx and Ember styles)

Checked with screenshots of the home page (headless Chromium, web build) in dark and light; no console errors. Not checked: inner pages, narrow phone screens, the installed Tauri app.

---

# Verification status (0.56.0: Pistachio lagoon style)

Checked with screenshots of the home page in dark and light (headless Chromium, web build); no console errors. Not checked: inner pages, narrow phone screens, the installed Tauri app.

---

# Verification status (0.55.0: Prism and Ruby styles, price colour per style)

Checked in headless Chromium (web build) with screenshots of Prism (light) and Ruby (dark and light) home pages; choosing a colour in Prism changed the price chip and was stored under plc:prism while Ruby kept the default; no console errors. Not checked: inner pages in the new styles, narrow phone screens, the installed Tauri app, whether the price colours are kept in backups (they are plain local settings).

---

# Verification status (0.54.0: three new interface styles)

Checked with screenshots in headless Chromium (web build): home page of neon (dark and light), arch (dark) and mist (light), and the editor of neon and arch; no console errors. Not checked: every inner page (book, trash, dialogs) in each style, narrow phone screens, the installed Tauri app.

---

# Verification status (0.53.0: incomplete documents)

Checked in headless Chromium (web build): the button marks the open document; it appears with its badge in a separate row, the complete one stays in the main grid; the filter chip counts it; the card button toggles it; the mark survives reopening. No console errors. Not checked: the installed Tauri app, backup/restore round trip of the mark, the look on a narrow phone screen.

---

# Verification status (0.52.2: back button)

Checked in headless Chromium (web build): book → back → my documents → back → home → back (message "no previous place"); honour declaration → home → back returns to the document with its content. No console errors. Not checked: the installed Tauri app, trash → back, documents opened from the clients book.

---

# Verification status (0.52.1: register as client from every document)

Checked in headless Chromium (web build): the button is present in the four forms; refused when no name; refused without the ID number; sale: two parties offered, the chosen one saved with address, birth and ID rows; honour declaration: ID number and place prefilled from the document; written request: an existing client is recognised and phone/e-mail are added without erasing the rest; other documents: dialog opens. No console errors. Not checked: French/English documents in the dialog, photo saving for these documents, the installed Tauri app.

---

# Verification status (0.52.0: file bag)

Checked in headless Chromium (web build) with a client of the clients book and with a typed name: the window lists the twelve procedures; choosing "unemployment allowance" for the client creates the request (name, birth, address, phone filled; the attachments list holds the honour declaration and the papers) and the honour declaration; the papers list ticks are kept; a French vehicle-sale bag creates the sale declaration and the receipt in French with the typed name; an empty name is refused; the previous bag is listed again and "Print the bag" puts the cover sheet and all the documents into the print area (6 pages for the vehicle sale); no console errors.

Not checked: the real printer / PDF output; the installed Tauri app; Word (.docx); the other nine procedures (same code, different data); the bag list (`itech-bags`) is not part of the backup file yet.

---

# Verification status (0.51.0: own wordings, clear a section, edit an added model)

Checked in headless Chromium (web build): adding an own wording and seeing it among the wording chips, its text used in the request with {الطلب} and {سيدي} filled; editing it (fields prefilled, name and opening changed); saving a written text as a wording (cut into opening / extra / closing); deleting it; the 🧹 button on the applicant card empties the fields in the form and the preview and typing refills normally; ↩ restores the cleared values; editing an added request model keeps its id and changes its name; title font inside text lines; no console errors.

Not checked: the installed Tauri app; Word (.docx); French and English wordings in the browser (same code as Arabic, not opened); the clear button on the job, identity, qualifications and model-information cards (same function, only the applicant card was opened); the new backup keys (export and import).

---

# Verification status (0.49.0: free placement of signature and stamp, sheet choice, blurrier windows)

Checked in headless Chromium (web build), with a real mouse and a five-sheet document:
- Free placement: press, hold and move the signature or the stamp in the preview; the copies on every chosen sheet follow; the place is saved with the document and kept after closing and reopening it; it is limited to the sheet.
- Sheet choice, separately for the signature and the stamp: the last (default), the first, every sheet, or chosen numbers such as 1,2.
- The clients drawer and the small windows are blurrier and more opaque (92 % body, 22 px blur) in the ocean theme.

Not checked: the real printer / PDF output; the Word export (it keeps the side-by-side placement, not the free one); touch screens; the installed Tauri app.

---

# Verification status (0.47.2: app lock)

Checked in headless Chromium (web build): set a code (4–8 digits only, mismatch and wrong length refused), reload asks for it, a wrong code shakes and refuses, the right one opens, the lock button locks at once, change and remove need the current code, 5 wrong codes wait 30 seconds; no console errors.

Not checked: the installed Tauri app; the lock does not encrypt the stored data or the backup files.

---

# Verification status (0.47.1: format bar under each of the three field titles)

Checked in headless Chromium (web build): the editor shows a format bar under the Arabic, French and English titles; turning bold off / choosing a size for one language changes only that title in a document of that language; no console errors.

Not checked: Word (.docx); a title placed "in the text" (one line with its value) still follows the value's format.

---

# Verification status (0.47.0: model fields inside the applicant block list)

Checked in headless Chromium (web build): ticking the applicant-block place adds the field to the show / order list; moving it to the top puts its line first in the preview; unticking its show box removes the line from the block; no console errors.

Not checked: Word (.docx); the title-hiding box of such a line (same code as the other lines).

---

# Verification status (0.46.0: title format of the model's own information)

Checked in headless Chromium (web build): each field shows two format bars (title, value); a size chosen for the title and another for the value both print on the right parts of the line; no console errors.

Not checked: Word (.docx); a title inside a text line placed "in the text" follows the value's format (the line is one piece).

---

# Verification status (0.45.0: several places and font choices for the model's own information)

Checked in headless Chromium (web build): ticking several places for one field (the line prints in each); the new place puts the line right after the opening sentence and before the following paragraph; unticking the last place puts the tick back; bold and size chosen for a field apply to its line in the text; no console errors.

Not checked: the font / size of a table in Word (.docx); French and English texts in the browser; fields saved with 0.44.0 (one place) are converted when read, tested in code only.

---

# Verification status (0.44.0: model-specific information in the written request)

Checked in headless Chromium (web build) and by running the code: the card appears for a model with ready fields (lost documents on the police declaration); typing in a table row, adding a row, a text field and the edit mode (add field) work and the preview shows the lost-documents table and the line added to the text; the job-seeker number prints under the reference line; the ready fields are replaced by the user's saved list and can be restored; no console errors.

Not checked: the installed Tauri app and the Word (.docx) export of the new table (the table uses the same HTML table style as the frame, but it was not opened in Word); French and English printing in the browser (only run in code); the wording of the ready fields should be read once. Field definitions are kept in the device storage next to the user's own models, so they are not in the backup file yet.

---

# Verification status (0.19.0: wording models of the written request)

Checked in the real app: the nine tone chips appear above the request text; each of the five tested tones (standard, greeting, urgent, thanks, commitment) changes the opening sentence in Arabic, French and English for a job request.

Not checked: every one of the 20 request types with every tone (the opening and closing follow the same pattern, the middle sentences are the type's own); the wording itself should be read once by someone who writes administrative Arabic and French daily.

---

# Verification status (0.18.0: large backups and backup reminder)

Checked in headless Chromium (web edition): restoring backups of 2, 8, 20 and 61 MB (20, 80, 200 and 600 documents) all succeed, survive a reload (61 MB in about 15 s); an old localStorage store is migrated once (3 documents) and its key removed; a failing write (simulated quota error) shows the three-language "storage full" message and leaves the current documents untouched; the backup reminder shows with documents and no backup, and disappears after a full backup.

Not checked: the installed Tauri / SQLite app (not built here: restore there is one SQL transaction by reading the code); files of hundreds of MB (the file is read into memory at once); a browser that refuses persistent storage; clearing the browser's site data still erases the documents, so keep real backups.

---

# Verification status (0.17.0: clients and people book)

Checked in the real app: creating a record from the home page with ready labels; inserting the name and the address into two chosen invoice fields (shown in the preview); the one-click client chip (name, address, tax number line); saving a second client from the invoice; the worker chip on a payslip; the backup file carries the book and the profile.

Not checked: the restore of those two items from a backup file; every kind of field (dates are skipped on purpose). Known limit of the single-file web edition: browser storage holds about 5 MB, so a large backup (about 8 MB and more) cannot be restored there; the installed app (SQLite) has no such limit.

---

# Verification status (0.16.0: month payslips at once)

Checked: the next-month suggestion in French (accents, capitals, d’ / de), Arabic (Algerian and Mashreq names), MM/YYYY and YYYY-MM styles, with the year rolling over after December; in the real app, two workers with three slips: the dialog lists the latest slip of each, creates the new month keeping only the base salary and % rates, clears the payment date, and a second run for the same month skips the existing slips.

Not checked: the annual summary of wages (not made).

---

# Verification status (0.15.0: company profile, invoice conversion and payment, page numbers)

Checked in the real app: profile saved, offered on a new invoice and on a new payslip, cleared; proforma converted to a new invoice (number 1/2026, date, subject line, original kept); part payment and paid lines; home role text and the unpaid filter; page numbers on a 2-page invoice (auto, none, always) and the printed PDF ("Page 1 / 2", "Page 2 / 2"); Word export of a 2-page invoice with the footer (LibreOffice).

Not checked: Microsoft Word itself; Arabic page numbers in Word; the profile is not part of the backup file (it lives in the browser / app preferences).

---

# Verification status (0.14.1: employer type is a profile)

Checked: choosing the ship owner type and the fishing template, typing one info value (Port), then going back to "Entreprise" or "Administration": the sheet template goes, the plain lines (Salaire de base, Primes et indemnités…) and the plain empty info return, and only what was typed (Port) stays; changing between sheet templates of other types works the same way.

Not checked: Microsoft Word itself.

---

# Verification status (0.14.0: employer types and sheet templates)

Checked: the supplied maritime "Fiche de paie" re-created field by field (27 000 − 3 105 − 135 = 23 760,00); the seven sheet templates open on one page (A4 and A5) in the real app, which fixes the earlier second blank page caused by the frame; each template sets its employer type when none is chosen and its suggestions appear (naval: ship name, registration, maritime booklet; farm: fellah card, area; health and school: approval no., address, level); the three new templates rendered in French.

Not checked: Microsoft Word itself, Arabic rendering of the three new templates, a real printer. SS and FNPOS names are suggestions only: type the amounts or percentages that apply.

---

# Verification status (0.13.2: invoice fields)

Checked: in the real app, hiding NIS, subject, amount in words, REF column, capital line and signatures removes them at once from the preview and stays after a reload; client underline / non-bold and a 28 px title apply; showing a field again brings it back; the Word export (LibreOffice) shows the same underline, size, hidden fields; the default look is unchanged. The earlier on / off switches (words, REF, signatures, footer) of existing invoices still hide those parts.

Not checked: Microsoft Word itself; every size choice on every template.

---

# Verification status (0.13.1: paper sizes and pages)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API): A4, A5 and Letter in the preview and in the PDF (page size and page count as expected, 30-line invoice on two pages with the table header repeated); a 12-entry CV on 2 pages (A4) and 3 (A5) with no text line crossing the bottom of a page window; honour declaration, payslip, sale, request, other documents and invoice open on one page; Word export on A5 opened in LibreOffice (A5 page).

Not checked: every one of the 22 CV templates on every paper size (side-bar layouts keep their 68 mm bar on small papers), a real printer, Microsoft Word itself. Pages after the first have a top margin of 0.6 × the document margin, and every page a bottom margin of the same size, so the first page leaves a little more room at the bottom than before.

---

# Verification status (0.13.0: invoices)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, `tsc` with only the `style.css` and Tauri module errors of a bare checkout): the supplied proforma re-created field by field gives 1 200 000,00 / 228 000,00 / 1 428 000,00 and its amount in words; all six templates in French, three in Arabic (right-to-left mirrored); no VAT, discount (amount and %), stamp duty (%), unreadable quantity and price (marked, no totals, dotted words), empty invoice, no REF column, logo and stamp pictures; 18 lines go slightly over one page and the screen says so; in the real app: new invoice from the home page, typing, adding a line, type / language / template chips, undo of a template change, no-VAT and stamp rows, logo upload, saving, home card (name, type and number, thumbnail, filter chip, backup group), next number and "start from" chips; Word export built with the real `docx` exporter and opened in LibreOffice (one page in the original, side by side and Arabic classic templates).

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, Microsoft Word itself, a real printer. The templates are models: VAT, stamp duty, mandatory mentions and numbering rules must be checked against current Algerian rules and your accountant; the app imposes none.

---

# Verification status (0.12.0: payslip suggestions)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API): wording per employer / status / gender; job family recognition on sample titles; adding a suggested line, deduction and information row; undo; reuse of an earlier payslip; earlier payslip tests re-run; A4 page counts for the two-copy template with few and several lines (with many lines it needs a second page and the screen says so); 390 px width.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, Microsoft Word, a real printer. The names of allowances and deductions are suggestions to be confirmed by the employer; they are not a legal list.

---

# Verification status (0.11.0: payslip)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, `tsc` with only the `docx` module not found by `tsc`): the spreadsheet's sample figures give 7,200.00 / 1,210.00 / 5,990.00; rates, several ways of typing amounts and an unreadable amount; all six templates in French and the original, two-copy and side-by-side in Arabic print on one A4 page; many deduction lines (17) stay on one page; the two-copy template with that many lines goes to two pages and says so; Word export opened in LibreOffice (blank-ish payslips: one page in classic, side by side and black and white; heavily filled ones can spill to a second page); today button; saved, reopened, filter chip, backup group, undo; 390 px width.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, Microsoft Word itself, a real printer. The payslip is a simplified model: it does not apply social security or income tax rules.

---

# Verification status (0.10.0: seven new administrative documents)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, `tsc` with only the three `npm install` errors): all seven types open from a new tab, in Arabic and in French, with no broken values and a fully French page apart from what the user typed; the amount in words for 28 values (1, 2, 11, 12, 21, 71, 80, 91, 100, 200, 1 000, 2 000, 22 000, 80 000, 200 000, 450 000, 1 250 000, 2 000 000...) in both languages, the dual forms before "دينار" (مائتا، ألفا، مليونا) and the French "de dinars" after a million; the amount box showing the automatic words live, typed words taking precedence; the statement following the fields until it is rewritten and coming back with "Rewrite"; feminine wording of the first party; the proxy, receipt, lease, work certificate (employer line, feminine employee, still working or end date), complaint (several fact lines), loss declaration and undertaking sentences against realistic data; suggestion chips adding and removing a line in multi-line boxes; switching type asks only when the text was rewritten and the change can be undone; every type in both languages prints on one A4 page; the signature boxes and the legalisation line stay together; Word export holds the document; home card, thumbnail, type label, filter chip, backup group and backup file; dark mode keeps the paper white; earlier undo, filter, pin and today-button tests re-run.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, the Word file in Microsoft Word itself (frames and spacing), the legal adequacy of the wording (these are models; a lawyer or the administration may require its own form), Arabic grammar of free text typed by the user, amounts above 999 999 999 999 or with centimes (centimes are ignored), very long complaints (they flow onto a second page without a frame).

Not done: housing and grant requests (they are written requests and can use the written request tab), English versions of the seven documents (Arabic and French only), per-field bold / underline (parts only).

---

# Verification status (0.9.0: undo, home filters and pins, today button, spell check)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, `tsc` with only the three `npm install` errors): filter chips with counts for five documents of four kinds, filtering, search kept when the filter changes, pin / unpin saved in the document and kept after editing it, pinned first with a star, the pinned chip appearing and disappearing; today button on the written request (year first, stored as ISO, shown on the paper), honour declaration, cover letter and sale declaration, none on birth or issue dates, placement in light and dark mode; spellcheck attribute and language on the free-text boxes (written request in Arabic, CV in French); undo of a deleted section with its entries, a deleted and a moved entry, a template change and a design reset (colour back), undo button enabled / disabled, Ctrl+Z outside a field works even after a click rebuilt the form and is left alone inside a field, the restored state is what gets saved, history cleared on opening another document, all six tabs render without errors.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, whether WebView2 actually underlines misspelled words (needs the Windows language dictionaries; only the attributes were checked), undo of adding a tag, a very large photo with twenty snapshots in memory, backup and restore with pinned documents on the Rust side (the mark lives in the free-form content).

Not done: wilaya → daira → commune lists (no official data available here; wrong data is worse than none), version history, redo, a separate attachments checklist (the attachment suggestions per request type already exist).

---

# Verification status (0.8.3: hiding the sale declaration's administrative lines)

Checked (headless Chromium, `tsc` with stubbed Tauri API): each of the four lines hidden and shown again, fixed word hidden alone, kept after reload, earlier sale tests re-run. Not checked: Word output, Windows build.

---

# Verification status (0.8.2: per-field formatting of the sale declaration)

Checked (headless Chromium, `tsc` with stubbed Tauri API): every field except the gender selector has bold / underline / size buttons; effect and isolation checked on seller name, buyer address, make, wilaya and place; switching a field's underline off under a whole-line underline; one-page PDF with a few enlarged fields; kept after reload.

Not checked: Word output of the new formatting, many very large fields at once (the page can overflow), Windows build.

---

# Verification status (0.8.1: gender on written request and honour declaration)

Checked (headless Chromium, `tsc` with stubbed Tauri API): honour declaration wording and inserted ready sentences switch both ways; French and English forms; written request substitute type, signature, military field hidden for women, feminine ready sentences; choice kept after reload; sale declaration tests re-run.

Not checked: every one of the request types in both genders and all languages, Word / PDF output of the feminine wording, Windows build.

---

# Verification status (0.8.0: sale declaration)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, `tsc`): empty and filled one-page A4 PDF in Arabic, filled in French and English; feminine seller wording; cleared header field stays empty; reopen; names suggested from an earlier declaration; untouched new declaration not stored; honour declaration and written request tabs still render; 390 px width; Word file converted with LibreOffice (one page).

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, real printer, Word file in Microsoft Word. In the LibreOffice rendering of the Word file the rule beside "أنا الممضي / إلى السيد" and some bold are lost.

---

# Verification status (0.7.0: backup, trash, colours, dark mode)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, strict `tsc` with only the three `npm install` errors): delete moves a document to the trash after a confirmation (row kept with `deletedAt`), trash view with days left, restore (mark removed), delete for good, empty trash, a document trashed 11 days ago is erased at load while 9.5 and 3 days are kept; full backup file holds documents, trash, suggestions, settings and the date in its name; after wiping all data, restoring brings back documents, both trash items (the one older than 10 days in the file gets a fresh 10 days), suggestions and theme; dark mode toggles on home, trash and editor, is remembered after reload, the CV, written request and honour paper keep a white background and their own ink; colour strength 0 / 1 on the sidebar, filled headings, banner and dark-sidebar layouts with a red and a yellow colour (exact colour at 1, text switches to dark on yellow, white on red, defaults unchanged at 0); template previews use the chosen colour; earlier checks (arrows, honour declaration, legacy data, Word, print, 390 px) re-run.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, the Rust side with the trash mark (the commands are unchanged and `content` is free JSON), restore of a very large backup, dark mode on a real touch device, all 22 templates at every strength, Word / PDF output of the new colour settings in Microsoft Word.

---

# Verification status (0.6.0: card arrows + honour declaration)

Checked (headless Chromium, esbuild bundle with a stubbed Tauri API, strict `tsc` showing only the three errors that come from `npm install` not having been run: the two CSS imports and `@tauri-apps/api/core`): arrow on each written-request card hides / shows its fields in place, title click does the same, values survive hiding and showing, collapse all / expand all, fold state survives a rebuild (changing the request type), preview and typing unaffected; tab list is CV / design / letter / written request / honour declaration; honour declaration filled with the sample data reproduces the model sentences ("السيد: ... المولود بتاريخ 19/03/1980 بالغزوات ... عن بلدية الغزوات", "حرر بالغزوات يوم 26/05/2026"); dates typed day first and stored as ISO; suggestion chips add / remove one declaration per line; dotted lines when the text is empty (1 to 8); header, frame, bold / underline / size per part; feminine wording and birth date taken from the CV; one-page A4 print to PDF compared with the attached model; Word file opened in LibreOffice; reopening on the right tab; thumbnail and search on the home list (search now reads the card's own title, which also fixes written requests); a 0.5.0 record without the new field opens and keeps its job-application data; 390 px layout without horizontal overflow.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, the Word file opened in Microsoft Word itself (page frame and exact spacing), printing through the real system dialog, a declaration longer than one page (the frame follows the first page only), file names with Arabic letters in the Word download (headless Chromium names it "download" for the original written request as well), touch devices.

---

# Verification status (written request changes)

Checked (headless Chromium, strict `tsc` with a stubbed Tauri API, TypeScript compiled to plain modules): birth date and letter date typed as AAAA/MM/JJ and printed as 1998/07/17, pasted JJ/MM/AAAA turned around; recipient over three lines with the subject still below it and no overlap; bold, underline and size per field in the preview; two certificates printed as separate lines, one unticked and left out; each of the 14 new request types produces its subject and text; a 0.5.0 record with a single diploma opens as one certificate.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, printing to PDF, the Word export opened in Microsoft Word (font sizes and underline are written as inline HTML), the suggestion popup on the new fields on a touch device.

---

# Verification status (0.5.0)

Checked (headless Chromium, esbuild bundle, strict `tsc` with stubbed Tauri API): Ctrl+wheel and button zoom, reset, scrolling when zoomed, one-page PDF while zoomed; city history stays within its CV language (fr, ar, en); written request fill, suggestions, type switch, military sentence, header, one-page PDF, Word download, reopen; one-page CV and letter PDF with the default template; narrow (390 px) layout.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, `zoomHotkeysEnabled` in WebView2, Word output opened in Microsoft Word, all 22 templates re-printed in this version, touch zoom on a phone.

Android build removed after these checks; type-check and the browser tests were run again.

---

# Verification status (0.4.0 + requested changes)

Checked (headless Chromium, esbuild bundle, strict `tsc` with stubbed Tauri API): both table templates in Arabic (RTL) and French, with and without photo; all 22 templates render without errors; typed birth date (JJ/MM/AAAA, invalid dates flagged, stored as ISO, survives reload); crop dialog (preset, drag, zoom, apply, re-crop, cancel) with the saved photo matching the chosen ratio; bold overrides in preview and in the Word export; font choice in preview and Word export; data saved by 0.4.0 still opens.

Not checked: `npm install`, `vite build`, `tauri build`, Windows packages, Android APK, real devices, touch dragging in the crop dialog on a phone, printing to PDF, Word output opened in Microsoft Word, how each font looks on a device that does not have it.


## Verification 0.86.0 — navy & gold template

- Rendered in headless Chrome (fr / en / ar, with and without photo, round / square, custom colours, bold overrides, 2-page flow) and compared with the supplied design.
- Regression: render output of templates 0–21 is byte-identical to 0.85.1 (3 languages × 22 templates).
- `tsc` reports no new errors in render.ts / model.ts / i18n.ts / main.ts.
- Not run: the real app in a browser/Tauri (node_modules not installed here), and a real Word file opened in Word.
