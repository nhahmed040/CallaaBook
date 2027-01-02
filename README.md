# CallaaBook – Cash & Expense

*Called CashBook until 3.1.0. "Callaa" means cash in Afaan Oromoo. The package id (`com.nhahmed.cashbook`), signing key, saved data and online data keep their old names, so it installs over CashBook and nothing is lost.*

A simple, offline cash book for Android (and the browser). Record cash in and cash out, see your balance, and keep several books.

## 3.11.0

- Swipe a pop-up down to close it (it asks first if something was typed).

## 3.26.0: home screen widget

- `CashWidget.java` shows the balance of one book with the buttons Cash in and Cash out. The page writes what is shown (`web/widget.js`); the widget knows nothing about the books.
- Settings → Look and language → Home screen widget: which book (or the one opened last) and "Add to home screen".
- With a PIN the balance is hidden, and not stored for the widget either. Showing it needs the current PIN. The buttons open the app, which asks for the PIN first.
- A tap never throws away something half typed. `MainActivity` is `singleTop`, so the app is never open twice.
- The balance changes when the app is open: a shared book changed by others shows "Balance when last opened".

## 3.25.1: the PIN protects itself

- Changing or removing the PIN, and switching the fingerprint on or off, asks for the current PIN (`checkPin`), not for the finger: others may have theirs on the phone. Wrong tries count together with the lock screen, and opening with a finger no longer resets them.

## 3.25.0: own pop-ups, tidier Debts

- `web/ask.js` replaces every `window.confirm` / `window.alert`: a title, a short text and buttons that say what they do. Use `await window.CBAsk.ask(text, { yes, no, danger })` and `window.CBAsk.tell(text)`. A function that now answers later is read with `CBAsk.after`.
- Debts: "List of debts (PDF)" and "Remind me on due dates" moved to the ⋮ menu at the top of the Debts screen.
- Setting a PIN for the fingerprint goes straight on to switching it on.

## 3.24.0: fingerprint unlock

Settings → Privacy → Fingerprint unlock. Android app on Android 9 or newer, off until switched on, needs a PIN, and the PIN always works. `FingerLock.java` asks Android and uses a key that Android destroys when a fingerprint is added to the phone: then the app asks for the PIN and fingerprint is off. The choice is kept on the phone (`cashbook.finger.v1`), not in backups. Like the PIN it is a lock on the screen; the data itself is not encrypted by it.

## 3.23.0: Google Drive backup

Settings → Backup and safety → Google Drive backup. Android app only, off until switched on. The same rules as the backup on the phone (`autobackup.js`), and restoring from Drive, also on a new phone. `drivebackup.js` asks, `DriveHttp.java` sends (to googleapis.com only), `DriveAuth.java` gets the permission `drive.file`: the app sees only files it made. On Wi-Fi only, unless switched off.

**To be set up once by the owner, or the app says "not set up"** (Google Cloud console, the project of the Firebase project):
1. APIs & Services → Library → **Google Drive API** → Enable.
2. Google Auth Platform → Data access → Add scopes → `.../auth/drive.file`. It is not a sensitive scope.
3. Google Auth Platform → Audience: publishing status **In production**. While it is "Testing", only listed test users can use it and the permission ends after 7 days.
4. Clients: there must be an Android client for `com.nhahmed.cashbook` with the SHA-1 of `app/cashbook.keystore` (the one of Google sign-in), and one for `com.callaabook.app` with the SHA-1 of the **app signing key** in the Play Console.

## 3.22.0: automatic backup on the phone

Settings → Backup and safety → Automatic backup on this phone. Off until switched on. `web/autobackup.js` decides when, `PhoneBackup.java` writes into the folder the user chose (Android's folder picker, no storage permission).

- When the app is opened, at most once a day or once a week. Android has no part in it while the app is closed. Nothing new since the last file: no new file.
- The newest 5 files are kept. Only files written by this installation are deleted, and only after the new one was written and its size checked. An empty app writes nothing. When more than half of the data is gone, the files of before are left alone for good.
- When the folder is gone or the phone is full, the first screen says so.

## 3.21.0: design

- Dark mode: the "Add New Book" card, the business icon and the dividers follow the theme (`--line` and `--card` never existed).
- The + stands beside the bottom bar and no longer lies on amounts.
- Buttons can be touched on at least 44 px. Chips and the icons in the top bar look smaller than the area that reacts.
- Line icons (`.lic`) in the bars and the list of books. Month names in the Gregorian calendar too.
- Entry form: amount first, date and time right under it. Nothing was removed.

## 3.20.0: conflicts, invites, PIN

**Publish `firebase-rules.json` again** (only `books/<id>/members` changed: 7 days, `code`). The same file must go to Construction PM and TruckBook. Until then everything works, but links do not expire.

- One entry changed on two phones: the newest change wins (`sync.E` and `sync.D` keep when it was changed or deleted; `u` online is now the time of the change, not of the sync). A change made after a deletion brings the entry back. It relies on the clocks of the phones.
- Invite links of a book work for 7 days (`invites/<book>/at/<code>`). Links from older versions have no end: cancel them once under Share → More.
- The code no longer stays in the list of members, where everybody in the book could read it. Removing a person or changing their rights cancels all open links.
- After 5 wrong PINs there is a wait, from 30 seconds up to 15 minutes.
- Switching light/dark, text size or a keyboard no longer restarts the Android screen, so a half-typed form stays.
- Fixed: amounts below half a cent were saved as 0; choosing "Team" again in shared work by piece; the total in an empty filtered Excel report; the day of the last backup after midnight.

## 3.19.2: data safety

**Update every phone that shares a large book.** An older version still cuts a book at 5,000 entries and then deletes the rest online.

- Lists are never cut when the data is read (before: 5,000 entries in a book, 50 books, 2,000 contacts, 20 businesses).
- An entry is deleted online only when it was deleted in the app (`book.sync.D`); one that is missing for another reason is downloaded again. An entry deleted without internet *before* this update may come back once.
- A red bar when the phone could not save, and when saved data cannot be read (it is kept as `cashbook.damaged.<time>`).
- A busy server, a Wi-Fi login page or a wrong clock no longer signs out or looks like "removed from the book".
- Tests: `node --test tests/unit/*.test.js`.

## 3.19.1: tidier project page

- One **+ Add** button beside the date with a list (worker, work by piece, team); the two wide buttons are gone. Short card, one line for each worker, warnings under the row.

## 3.19.0: income tax, pension, payment sheet

- Off until switched on in a project (`site.tx` = first day it counts, always the start of an Ethiopian month). `worker.tm` = always / never, otherwise free up to 30 working days in 12 months (Regulation 410/2017, art. 54); a monthly salary always pays.
- `lablogic.js` `owed` = what should have been kept up to a day, month by month over all projects with tax; the month with the 31st day is taxed whole, earlier months are not. Rates: Proclamation 1395/2025 from Hamle 2017, before that 979/2016. `keep` = the part for one payment; it is stored in the payment (`[cash, off, account, tax, pension]`), so later changes do not touch old payments but are settled in the next one.
- Pension 7% (employer 11%) for chosen workers, without overtime.
- `web/tax.js`: texts, fields and the payment sheet to sign (landscape PDF and Excel).

## 3.18.0: month, piece, teams

- `lablogic.js`: a wage entry of a worker has a kind `k` (day, `m` month, `p` piece, `x` none); records `j` (work), `i` (kind of work with its last price), `g` (team). `salaryTo` explains how a salary grows day by day; `ledger` lists what makes up the earnings.
- `web/piece.js`: units, kinds, teams and the form. A supervisor writes work without prices (`j` inside his mark online), so the rules did not change.
- **All phones of an account need 3.18.** Older versions do not know month and piece: they show no wage for such a worker, and saving that worker there removes his salary.
- Fixed: a supervisor's marks could stay unseen by the owner until the next change when the connection broke at one moment.

## 3.17.0: accounts, project types, paydays

- `web/banks.js`: bank and mobile money accounts of people (`state.accts`, online `users/<uid>/callaabook/accts`), verifying, and the list of banks (32 licensed banks, June 2025). Entries and debts only keep `acc = bank|last 4|id`; the full number never goes into a shared book.
- `lablogic.js`: `t` = type of a project, `pd` = payday of a project or a worker, `payStatus` = what is due since when. Nothing stored means construction and weekly from the first marked day.
- Foremen are called supervisors in the app. No new rules.

## 3.16.0: foremen

In the app a "site" is called a **project** (more general); the code and the online data keep the word `site`.

**Publish `firebase-rules.json` again** (new parts `sites` and `sinvites`; nothing else changed). Until then sharing a site is refused with a clear message; everything else works. The same file is in Construction PM and TruckBook.

- `web/sitelink.js`: what is online for a shared site, and how the marks of owner and foreman come together (described at its top). The owner's mark wins and closes that mark for the foreman.
- Wages are in their own place online, only while a foreman is allowed to see them, and the rules refuse reading to everybody else.
- The app lets a foreman change today and the 2 days before. The rules accept days up to about two weeks old, so that marks made in time without internet can still be sent later.

## 3.15.0: labour

- `web/lablogic.js` counts (records, wages, dues, merging), `web/labour.js` has the screens and texts. The format of the records is described at the top of `lablogic.js`.
- Online: `users/<uid>/callaabook/labour/<bucket>/<id>` and `users/<uid>/callaabook/labv/<bucket>` (a version text that changes with every change, so an unchanged month is never downloaded again). No new rules are needed.
- A wage payment or advance makes one cash entry; that entry can only be changed from the Labour tab.
- Reports moved from the bottom tabs to the top right on phones. On a computer it stays in the side menu.

## 3.14.0: debts in parts

- A debt record can have `parts: [{ d, a }]` (date, amount; they always add up to the amount, `L.fitParts`). `due` then holds the first date, for older versions. `parts: []` means one piece; a record without `parts` was written by an older version, and the parts already on this phone are kept.
- `debtPeople` puts every open part into `open` with its own date, so late amounts and reminders work per part.

## 3.13.0: debts

- The form and the choice of a person are in `web/debts.js` (with its texts); saving and lists are in `app.js`, counting in `logic.js` (`debtPeople`, `left` = what is still open of one record).
- A debt record now has `time` and `photos`. Photos stay on their phone, as with entries; a record saved by an older version keeps the time and photos this phone already had.
- A payment chosen for a book, while the debt itself is in no book, shows a warning; the tick also adds the missing entry on its own day.

## 3.12.0: category list, time of an entry

- `web/cats.js`: the list behind the Category box (used in this book, my own, starter list per cash in / cash out). Entries keep the category as plain text; `state.cats` only holds what was added and removed, on this device and in the backup.
- Entries have a `time` ('HH:MM', '' for older ones). It is sent only when set, so signatures and rules stay as they were. Order: `L.byWhen`. Settings → Clock shows it like the phone or as Ethiopian time.
- The entry form has no "More" fold any more; Cancel and Save stay at the bottom.

## 3.10.0: ready for Google Play

- **Android 16** (`targetSdk 36`): the page stays between the system bars (`frame()` in `MainActivity`), and Back goes through the back dispatcher.
- **Delete account and data** (Settings, `web/account.js`; on the web `delete-account.html`): only the CallaaBook data, or the whole login with everything in the three apps. Any new place where one of the apps stores something online must be added to `eraseAll`.
- **Privacy policy:** `web/privacy.html`. Change it when the app stores or sends something new.
- **Two versions of the app:** `side` (`com.nhahmed.cashbook`, the APK that is passed around, public key) and `store` (`com.callaabook.app`, Google Play). `.github/workflows/store.yml` builds the signed store file from the secrets `STORE_KEY_B64` and `STORE_KEY_PASSWORD`. The store key is never committed.

## Easy sharing (3.9.0)

Sharing is one small window (`web/share.js`, the same file in CallaaBook, Construction PM and TruckBook), opened with 👥 from the thing itself.

- People on the list: one tap on **Share**. A person asked by email gets it by itself after accepting (kept in the sign-in settings as `wishes`, only while the app runs on this device).
- **Invite links:** `https://nhahmed040.github.io/CallaaBook/join.html#<app>/<code>/<name>` (page: `web/join.html` in the CallaaBook repo). The page opens `callaabook://join/...`; `JoinActivity` hands it to the app, which asks before joining. The code stays after the `#`, so no server sees it.
- **Install button of that page:** the release `latest-apk`, renewed by `build-apk.yml` on every push to `main`. Do not rename the tag or the APK.
- Codes still work: the Join box takes a code, a link or the whole message.

## Features

- **Multiple cashbooks** (Shop, Home, Project…), each with its own balance
- **Add, edit and delete entries** (tap an entry to edit it)
- **Search and filters** by category, remark, type and date range
- **Reports**: monthly totals, cash in/out by category, and a 6-month chart
- **Backup and restore**: save all data to a `.json` file and load it on another phone; CSV files can be imported into the current book. Photos are backed up separately (Settings → Backup photos) and restored with the same Restore button
- **Export** the current book to CSV (saved to Downloads)
- **Dark mode** (follows the system, or choose light/dark)
- **PIN lock** (4–8 digits; locks again when you leave the app)
- **Currency** (ETB, USD, EUR, GBP, KES, SAR, AED, or none) and **languages**: English, Afaan Oromoo, አማርኛ
- **Ethiopian calendar (E.C.)** as an alternative to Gregorian (Settings → Calendar): dates are shown, picked (day/month/year with 13 months incl. Pagume) and grouped into months in the Ethiopian calendar, including reports and printed certificates. Dates are still stored as Gregorian, so CSV exports and backups stay compatible
- **Online sync and backup** (optional, Settings → Online sync & backup): sign up with your name, phone, company and role. After that **all your books sync automatically** to your account and appear on any phone where you sign in, you can back up and restore everything, and you can share a book with another person. The owner chooses per invite whether the other person can **edit** or **view only**, can change a person's role later, remove them, or stop sharing. Changes sync automatically (and with "Sync now"); edits made on both phones merge entry by entry, the newest edit wins. Photos, projects and PINs are not uploaded.
- Data stays on your device unless you turn on online backup or sharing. The only permission is Internet, used only for that.

> The Afaan Oromoo and Amharic text should be checked by a native speaker (`web/i18n.js`, `web/i18n-more.js`, `web/i18n-contacts.js`).
> The PIN is a simple lock for casual privacy, not strong encryption.

## 3.8.2 – A shared book never replaces yours

When a book arrived from the account (shared by someone, or made on another phone), a single book without entries was taken for the unused starter book and removed. Now only the untouched "Main" book of a new phone is dropped, and only when your own books arrive.

## 3.5.0 – Computer version

The same app in a browser: **https://nhahmed040.github.io/CallaaBook/**, published by `.github/workflows/web.yml` on every push that changes `web/` (once: Settings → Pages → Source: GitHub Actions).

- Screens of 900 px and wider show the books and the open book side by side (`body.wide`). Keys: N, I, O, /, Enter, Esc.
- **Own storage names:** all pages of one github.io account share one browser storage, so on the web every name starts with `callaabook/` (`web/store.js`). In the Android app the names are unchanged.
- **Signing out** on the web syncs first, warns about anything that is not online (last changes, books kept off sync, photos, contacts) and then removes everything from the computer.
- **One tab at a time:** a second tab takes over and the first one stops writing.
- `web/sw.js` keeps the app's files for use without internet; the workflow stamps each version. New files in `web/` must be added to its list.
- The web version never writes the account's online backup, because contacts, businesses and photos may exist only on the phone. A new, empty phone no longer replaces it at sign-in either.
- **Forgotten password** link in the sign-in form (app and web). Google sign-in is still only in the Android app.

## 3.4.0 – Add-only role, transfers, repeating entries, budgets

**Publish `firebase-rules.json` again** (the `books` part changed: role `add`). Until then invites for the new role are refused; everything else works.

- **Add entries only** (`add`, invite codes start with A): sees the whole book and adds entries; an entry can be corrected until it is sent, then only the owner or editors change it. The rules allow this role to write an entry only when it does not exist yet. The phone of such a member needs 3.4.0 or newer.
- **Transfer** between two books: one entry in each, tied by `tr` (the id of the other half). It changes both balances but is not income or spending: Reports and budgets leave it out, and a report of all books leaves out both halves.
- **Repeating entries** (More → repeats every week, month or year): on the day the app asks *Add* or *Skip*; nothing is added by itself. Months follow the calendar in use. Stored in `users/<uid>/callaabook/repeats`, like debts; the entry gets the same id on every phone, so it cannot be added twice.
- **Monthly budget** per category and for all spending, per book, with a warning at 80 % and when it is passed. In a shared book the owner sets it (`books/<id>/meta/budgets`).

## 3.3.1

- Buttons on a person's page fit narrow phones in every language; "Amount" no longer reads "Total" in Afaan Oromoo and Amharic.

## 3.3.0 – Debts and person statement

- New **Debts** tab: a running account per person. *I gave* / *I got* (goods or money) with amount, date, pay-back date and what it was for; the difference is what they owe you or you owe. Payments settle the oldest amounts first.
- **Separate from the books** until money really moves: "Did money move?" records a cash entry in the book you choose. The record and that entry stay in step when either is edited.
- **Statement** of a person as PDF or print (debts only, or with all other cash entries of that person), and a list of all debts. **Remind** opens WhatsApp or SMS with the text ready. Phone notifications at 9:00 on the pay-back date and the day before (Android, off until switched on).
- Online the debts are in `users/<uid>/callaabook/debts/<id>` as `{u, d}` or `{u, x: 1}` (deleted); the newest version of a record wins. They are private to the account: they are on all your phones but are not part of a shared book. No change to the database rules.

## 3.2.0 – New name, PDF sharing, reports from any filter

- **CallaaBook**: new name and icon.
- **Export report**: quick periods (today, week from Monday, month, year, all), kind of report (all entries, day by day, by category) and filters (type, category, contact, mode, member, search word). **Report of these** in a book's list opens it with the list's filters.
- A filtered report shows cash in, cash out and net only: an opening or running balance would be misleading when entries are left out.
- **Share PDF** opens Android's share list (`shareFileB64` in `MainActivity.java`). The PDF is made in the app (`web/pdf.js`): pages are drawn with the phone's fonts and stored as pictures, so text in it cannot be selected. Print (`web/print.js`) uses the same report data.
- Excel has a **Day by day** sheet. Reports has a **Day by day** panel for the chosen month.

## 3.1.0 – Opening balance, balance after each entry, simpler screens

- **Opening balance** per book (New book, or ⋮ → Opening balance): money that was there before the first entry; it can be negative. It counts in the book's balance, not in Cash in or the monthly reports. In a shared book only the owner sets it; it is stored in `books/<id>/meta/opening`.
- **Balance after each entry** in the list, in date order, also while a filter is on.
- **Reports**: Excel and PDF start with the opening balance (everything before the first day of the report), show the balance after each entry and end with the closing balance.
- **Entry form**: amount, category and remark in front; date, contact, payment mode, member and photos under **More**, whose line shows what is set.
- One **Filter** button instead of the always-open filter panel; amounts shrink to stay on one line; the search button keeps its shape in Reports and Settings.

## 3.0.3 – Fixed Firebase connection

The Advanced boxes (database URL and Web API key) are gone; the app always uses the connection built into it.

## 3.0.2 – Own place for the online backup

The online backup is now saved in `backups/<uid>/cashbook`. Before, it replaced everything in `backups/<uid>`, including the backup of the Construction Project Management app. An older CashBook backup is still found by Restore until the first new one is saved. The database rules do not need a change.

## 3.0.1 – Online projects are left alone

**Do not use 3.0.0.** On its first sync it deleted the user's online projects, but the same Firebase database is used by the Construction Project Management app. 3.0.1 removes that clean-up: CashBook no longer reads or changes `projects/`, `pinvites/` or `users/<uid>/projects`.

`firebase-rules.json` in this repository now holds the rules of all apps on this Firebase (CashBook, Construction Project Management and TruckBook) and is safe to publish. Do not remove the `projects`, `pinvites`, `plog` or `truckbook` parts: the other apps need them.

## 3.0.0 – Projects removed

CashBook is now a plain cash book for everyone. The whole **Projects** part is gone: construction projects, the bill of quantities and its Excel import, payment certificates, advance payment, retention and final payment, variation orders, supplier bills, labour, site diary, project sharing, reminders and phone notifications.

- **Your cash books are untouched**: books, entries, photos, contacts, businesses, Reports, the Excel/PDF report export, backup and restore, sharing a book, the contact picker and the Back button all work as before.
- **Project data is deleted** the first time 3.0.0 opens: projects, their trash entries, the old reminder settings and the phone-notification alarms are removed from the phone. There is no backup of this data. Older backup files that contain projects can still be restored; the projects in them are ignored.
- **Online**: nothing is deleted. Online projects belong to the Construction Project Management app, which uses the same Firebase database (see 3.0.1).
- Entries lose the old cost-code, section, bill and certificate fields; the payee/contact stays.
- The code of the removed features is still in the git history (up to 2.25.2).

_Older notes below describe features that no longer exist in the app (Projects) up to 2.25.2._

## New in 2.0

- **Contacts** (customers and suppliers), picked from your phone book or typed in: attach one to any entry, search entries by contact name or phone, and see each contact's running totals (money in, money out, net) in the Contacts tab
- **Entry filters** by contact, payment mode (cash, bank, mobile money, cheque), member (who recorded it) and category
- **Businesses**: group books under several businesses, each with its own staff list and roles (manager, accountant, cashier, viewer)
- **Reminders** for supplier bills (with an optional due date) and client certificates that are unpaid or overdue
- **Report export** (Excel) for any date range
- **Excel exports in your own layout**: the Interim Payment Certificate (Certificate, Summary and BOQ sheets) and the Summary BOQ follow the Gamachis workbooks, with live formulas. Previous / Current / Total-to-date quantities come from the certificates already issued.
- Staff roles inside a business are a directory. Access to a book is still controlled by sharing that book (edit or view).

## The Entries tab (2.2)

The Entries tab opens on a list of your books, newest change first: a business switcher with a staff button, sort (last updated, name, balance), book search, an "Add new book" card, and one row per book with its balance and last update date. Tap a row to open that book's entries (the arrow or the Entries tab brings you back). The three-dot menu on each row has rename, export, share with people, link to a project, move to a business and delete.

## Payment certificate rules (2.1)

- BoQ quantities and unit rates keep up to 6 decimals (rates from a rate analysis such as 515.58522 are not rounded to 2), and totals add the unrounded line amounts like a spreadsheet, so they match your Excel BoQ.

- Net payable = work including VAT − retention (% of work including VAT) − advance repayment − penalty
- Advance payment received (default 20% of the contract sum **including VAT**; the Overview shows the contract sum, the VAT and the sum including VAT) and advance repayment (default 20% of the work including VAT, never more than the advance still unrecovered) are set in the project details; repayment can be overwritten on each certificate. Penalty is an amount on each certificate.
- Withholding tax (default 3% of the work before VAT) and withheld VAT (50% of the VAT, 7.5% at 15% VAT) are not part of the certificate. They are deducted after the net payable, in the app only: cash to receive = net payable − both. The client's receipt numbers for each are recorded under "Tax receipts".
- The printed and Excel certificates do not show withholding.


The APK is built automatically by GitHub Actions.

1. Open the **Actions** tab of this repo and choose the latest **Build APK** run
2. Download the **CallaaBook-apk** artifact (a zip containing `CallaaBook.apk`)
3. Unzip it on your phone and open `CallaaBook.apk`; allow "Install unknown apps" if Android asks

To publish a downloadable release, push a tag such as `v1.3`: the workflow attaches `CallaaBook.apk` to that release. You can also run a build manually from the Actions tab.

### Updating

Builds are signed with a fixed key (`app/cashbook.keystore`), so a new APK installs over the old one and keeps your data. This key is public in the repo on purpose: it is for sideloading your own build only, not for app stores.

> Updating from 1.1 or 1.2 to 1.3 keeps all your data. Versions before 1.1 were signed with a throwaway key. To move from one of those, **export your data first** (Settings → Export this book, per book), uninstall the old app, install 1.1, then use **Restore from file** to import the CSV.

## BoQ editing, summary rows and confirmations (2.3)

- Every BoQ row has a **⋯** menu: edit, insert item above or below, insert summary row above or below, move up or down, delete. **Add item** still adds at the bottom and numbers are never changed for you.
- A **summary row** (default label “Total carried to summary”) adds up every item above it, back to the previous summary row. It is not counted again in the BoQ total. It shows in the app, print, CSV (marker `SUM` in the No column) and the Excel BoQ (live `SUM` formula); section totals in Summary BOQ skip it.
- “Received (incl. advance and tax withheld)” = advance + cash received on certificates + withholding tax + VAT withheld.
- Actions that cannot be undone now ask first and name what is affected: mark wages paid, receive payment, pay a bill, delete a BoQ row, remove a member from a shared book, revoke invite codes, sign out, remove the PIN.

## Variation orders, amounts and About (2.4)

- **Variation orders per certificate:** on a certificate tap “Variation orders” and add items (description, unit, quantity, rate). Their total is added to that certificate's work before VAT, then flows through VAT, retention, advance repayment and net pay. An automatic advance repayment follows the new work. They show on the printout and in the certificate Excel (extra “Variation” sheet and the Contract Value block).
- **Received (Net Payments + Advance)** = advance + the net payable of every certificate (before withholding and VAT withheld).
- **Client and contract** shows the amount beside each percentage: advance recovered and still to recover, VAT, retention held, withholding tax, VAT withheld (totals from certificates so far).
- **About** has the description, version and build, contact details, what's new, a short how-to and a backup button. The database-rules viewer is gone from the app (rules stay in `firebase-rules.json`).

## Variation Order, Due from client (2.5)

- **Variation Order per certificate:** BoQ items whose executed quantity goes over the contract quantity give Variation order 1, 2, 3 … (only the excess added since the previous certificate counts). It is already inside the certificate's gross, so it shows as an “of which” line in the app, the printout and the certificate Excel. The Excel gets a **Variation Order** sheet following the Gamachis format (contract qty and rate, executed qty, exceed qty, amount, live SUM, four signature blocks). Later orders add a column for the quantity already varied.
- **Extra items (not in BoQ)** (previously “Variation orders”) are still added to the certificate's work and appear in the Variation Order sheet and printout.
- **Due from client** = net pay − (cash received + withholding and VAT withheld whose tax receipt is entered). Record receipts as the cash that reached you; the tax parts settle when their receipts are entered on the certificate.
- **Contractor name** is set in the business (Entries → business → edit) and prints on the Variation Order sheet.

## Summary lines, group titles and one contractor name (2.6)

- **BoQ row types:** items, plain rows (notes and unpriced lines, shown as before, never in the Summary sheet), **Summary line** and **Group title**. The Summary sheet is built only from Summary lines (title + total of the items above, back to the previous summary line) and Group titles (A, B, … with TOTAL (A) when the next group starts). Items after the last summary line show as “Items not in a summary line”.
- **Existing projects** are converted once on first load: each section with priced items gets a Summary line at its end (titled like the section), and lettered headings (“A. Substructure”) become Group titles. Delete or rename what you do not want. “Create summary lines from headings” in the BoQ tab repeats this for a project that has none (for example after a CSV import). CSV markers: `SUM` and `GROUP` in the No column.
- **Contractor name** is the one field in Edit project details; it appears on the certificate, Summary, BOQ and Variation Order sheets, printouts and signature blocks. The business form no longer has a contractor field.

## Profit and cost control (2.15)

- A **Profit and cost control** panel on the project Overview: work certified, costs so far, profit so far and margin, progress vs spending, the expected cost and profit at completion (costs scaled by BoQ work done, from 10% progress), profit if you stay within budget, and where the money went by cost type (⚠ when over budget).
- Warns when you have spent a larger share of the contract than the share of work done, or when the forecast is a loss.
- Each project card shows **Profit so far**.

## Monthly progress (2.14)

- On a project's **BoQ** tab, **Update progress (this period)** lists every BoQ item under its group/section title. Type the quantity done this period (or tap **100%** to finish the item). It shows to-date quantity and %, warns when an item exceeds the BoQ (becomes a variation), and keeps running totals: BoQ total, certified so far, work this period, done but not certified, BoQ value still to do.
- **Save progress** adds the quantities to each item's done quantity; **Save and create certificate** also opens a new certificate with the uncertified amount filled in.

## Cash forecast (2.13)

- **Projects → Cash forecast** lists the money you expect (unpaid certificates with an expected date) and the money you must pay (supplier bills by due date, workers' unpaid wages), with the net for the next 30 days.
- Expected date of a certificate = approval date + payment days (submitted but not approved: sent date + approval days + payment days). A draft has no date yet.
- **Edit project** now has *Client approval takes (days)* (default 14) and *Client payment takes after approval (days)* (default 21). The follow-up reminders use them per project.

## Camera and calculator (2.12)

- **Add photo** now asks **Take a photo** (opens the camera) or **Choose from gallery**.
- Entries have a 🧮 button next to Amount: a calculator for things like `12×350+1500` (brackets, %, decimals). **Use result** fills the amount. The same button appears next to every number field in forms (payments, receipts, rates).

## Share a project (2.11)

- On a project's **Overview**, **Share this project online** (you must be signed in under Settings → Online). Then **Create invite code** as **View only** or **Can edit** and send the code. The other person pastes it in Settings → Online → *Join*.
- **View only**: sees the BoQ, certificates, bills, labour and balances live; editing buttons are blocked. Print and Excel/CSV export still work.
- **Can edit**: changes BoQ rows, certificates, bills and workers. Every BoQ row, certificate, bill and worker is merged separately. If two people change the very same item between two syncs, the one who syncs later keeps their version and is told.
- Photos stay on each phone. Costs from cash books are not part of the share (share the books too if needed).
- Deleting a shared project as owner removes the online copy for everyone; a member who deletes it just leaves.
- **Update the database rules once**: replace the Realtime Database rules with the new `firebase-rules.json` and Publish. Without it, sharing a project shows a permission error (books keep working).

## Certificate status and follow-up (2.10)

- Every certificate has a status chip: **Draft → Submitted → Approved → Paid**. Tap **Change status** and enter the date. Certificates without a status are shown as Paid when fully received, otherwise Draft.
- Reminders (home and project screens): a submitted certificate not approved after 14 days, or an approved one not paid after 21 days, turns red. A draft older than 7 days is listed as a gentle reminder. Paid certificates never remind.
- The red banner now says "bills or certificates need follow-up".

## Import the BoQ from Excel (2.9)

- On a project's BoQ tab, **Import BoQ (Excel or CSV)** reads an `.xlsx` file directly (no CSV conversion).
- The sheet with a header row of Description / Unit / Qty / Rate is found automatically (sheets named BoQ first).
- Row types are detected: rows with qty and rate = item; “Total carried to summary” = total; “A. Substructure” = group title; “2. Concrete work” = summary line; other text rows = plain rows. Grand total and VAT rows are left out.
- A preview lists every row with its type and the contract total before anything changes. Choose **Replace** or **Add after current rows**; an Undo message follows.
- Item descriptions can now be up to 400 characters.

## Never lose your data (2.8)

- **Back up everything** (Settings → Data) saves one `.json` file with all books, projects, contacts **and photos**. On a new phone use **Restore from a backup file**. Old backup files and the separate photo file still restore.
- The app shows a reminder on the Books screen when there has been no backup for 7 days (or ever). “Later” hides it for a day.
- Before a restore the current data is kept on the phone: **Undo last restore** brings it back.
- **Recently deleted**: deleted entries, BoQ rows, bills, certificates, contacts, projects and books stay recoverable for 30 days (Settings → Data), and a “Deleted · Undo” message appears right after each deletion. Photos of deleted items are kept until the item is deleted for good.
- The trash is local to the phone and is not synced online. Restored books come back as local copies.

## Five BoQ row types (2.7)

- **Item** (priced), **Plain row** (note, never in the Summary sheet), **Summary line** (a title such as “1. Excavation and Earth Work”; its value is the next total below it), **Total carried to summary** (adds up the items above it back to the previous total, as before) and **Group title** (A, B … in the Summary sheet).
- Add or change any row with the **Row type** drop-down (Add item / Add row (any type), or edit a row). The form shows only the fields the type needs. The ⋯ menu inserts above or below and moves rows.
- Each type has its own style in the app, the printout and the Excel BoQ (group: dark bar; summary line: tinted with accent; total: ruled and right-aligned; plain: italic grey).
- Projects from 2.6 are converted once: each section title becomes a Summary line at the start of its section and the total goes back to “Total carried to summary”. A Summary line with no total below it shows 0.00. CSV markers: `LINE`, `SUM`, `GROUP`.

## Build locally

Needs JDK 17, the Android SDK and Gradle 8.7:

```bash
gradle assembleDebug
# APK: app/build/outputs/apk/debug/app-debug.apk
```

## Project layout

| Path | Purpose |
| --- | --- |
| `web/` | The app itself (`index.html`, `style.css`, `app.js`, `logic.js`, `print.js`, `photos.js`, `i18n*.js`), also runnable in a browser |
| `app/` | Android wrapper (a WebView that loads `web/` from the APK) |
| `.github/workflows/build-apk.yml` | Builds the APK on every push |

To try the web version only, open `web/index.html` in a browser.

## Notes

This is an independent project and is not affiliated with any commercial cashbook or wallet app.

## Online backup and sharing: one-time setup (about 5 minutes)

The app has no server of its own. You create a free Firebase project that belongs to you, and every person who shares books uses the same project.

1. Go to <https://console.firebase.google.com>, sign in with Google, **Add project** (turn Google Analytics off).
2. **Build → Authentication → Get started → Email/Password → Enable → Save.**
3. **Build → Realtime Database → Create database** (pick any location, start in locked mode). Copy the database URL shown at the top, like `https://yourproject-default-rtdb.firebaseio.com`.
4. In Realtime Database open the **Rules** tab, replace everything with the contents of [`firebase-rules.json`](firebase-rules.json) (also shown in the app under *Show database rules*) and **Publish**.
5. **Project settings (gear) → General → Your apps → Web (`</>`)** and register an app; copy the `apiKey` value.
6. In CashBook go to Settings → Online backup, enter the database URL, the Web API key, your email and a password, and tap **Create account**. Other people use the same URL and key with their own email.

The app is connected to the project in `web/cloud-config.js` (database URL and Web API key), so users only enter an email and password. Since 3.0.3 the connection cannot be changed in the app; a URL or key typed in an older version is ignored.

To share a book: open it, Settings → **Share this book**, pick *View only* or *Can edit*, **Create invite code**, and send the code. The other person signs in and pastes it under **Join a shared book**.

Notes: the free Firebase plan is plenty for cash books. Anyone with your database URL and key can try to create an account, so only give them to people you trust, and you can turn sign-ups off or delete users in the Firebase console. Online backup keeps the latest copy only.

**Update the rules once more for v1.7:** replace the Realtime Database rules with the new `firebase-rules.json` (it adds the `users` section for profiles and the list of your books) and Publish. Without this, signing up works but profiles and syncing to a second phone are refused.

## Google sign-in (Android app)

"Continue with Google" appears on the sign-in screen in the Android app. It needs, in Firebase: Authentication → Sign-in method → **Google** enabled, and an **Android app** registered with package `com.nhahmed.cashbook` and the SHA-1 of `app/cashbook.keystore` (`keytool -list -v -keystore app/cashbook.keystore -alias cashbook -storepass cashbook-sideload`). The Web client ID of the Google provider is set in `web/cloud-config.js`. A Google account with the same email as an existing email/password account is the same account in CashBook. Phone (SMS) two-factor is not supported yet.

## 2.16.0

- **Supplier statement**: in a project's Bills, a printable/CSV statement per supplier (bills, payments, running balance).
- **Worker statement**: in Labour, days and wages per worker for this week, this month or all time, with paid / not yet paid.
- **Site diary**: new Diary section in each project (date, weather, workers on site, work done, problems, visitors, photos) with a printable weekly/monthly progress report. Shared projects sync the diary; photos stay on each phone.
- **Search** (🔍 at the top): finds entries, bills, certificates, BoQ rows, diary notes and contacts, and jumps to them.
- **Quick add**: recent categories appear as tap chips in the entry form.

## 2.17.0

- **Afaan Oromoo and Amharic** for every screen added since 2.3 (cloud sync, sharing, certificates, BoQ import, progress, forecast, profit, diary, statements, search). Please have a native speaker review the wording.
- **First-time guide** on a fresh install (also under About → Show the quick guide).
- **Weekly worker pay reminder**: unpaid attendance shows in Reminders; it turns urgent once the oldest unpaid day is 7 days old.

## 2.18.0

- **Cost control per BoQ section**: bills and cash-out entries (in books linked to a project) can be tagged to a BoQ section (a summary line such as "1. Excavation", or a group heading when the BoQ has no summary lines). The Overview profit panel shows cost against the contract value of each section, with a warning when a section is over. Costs not tagged to a section are listed separately.

## 2.18.1

- Progress update window is taller and the item list is much bigger: totals are in two columns and the buttons sit together at the bottom.

## 2.19.0

- **Progress update works per payment**: each item shows Previous (at the last certificate), Current (this payment, the box you type in) and Up to date (Previous + Current). Saving sets the item total to Previous + Current, so you can correct this payment before issuing the next certificate.

## 2.19.1

- Excel and print: plain rows are bold; group title rows and summary line rows use lighter blues (a stronger blue for group titles, a paler blue for summary lines).

## 2.20.0

- **Certificate lock**: only the latest certificate can be a draft. A draft follows the live progress; a **Refresh from progress** button recalculates its quantities and amount, and Update progress offers it after saving. Submitted, approved and paid certificates, and every earlier certificate, are locked: their quantities are frozen and new progress counts for the next payment. "Previous" in Update progress now comes from the last locked certificate, and a BoQ item's done quantity cannot be set below it. Only the latest certificate can be set back to Draft (with a confirmation). Submitting a draft whose progress changed asks whether to refresh it first.
- **Certificate Excel, BoQ sheet**: summary line rows no longer show totals; the totals stay on the "Total carried to summary" rows.

## 2.20.1

- Update progress: the section heading no longer overlaps the item text when scrolling, and the explanation line is one line so the item list gets more room.

## 2.20.2

- Update progress: tiny leftover differences (under 0.005, such as 0.002) are no longer shown in the Current box, and saving no longer changes quantities you did not touch. Quantities keep 6 decimals instead of being rounded to 2.

## 2.20.3

- Update progress: leftover differences up to 0.01 (for example 0.005) are treated as rounding noise and hidden.

## 2.25.2
- The final certificate is always labelled "IPC - Final" (app, print and Excel), whatever number was typed.

## 2.25.1
- Certificate Excel: the "Advance paid" row is now merged across the amount columns like the rows below it.
- Certificate Excel: the table is now "Previous Payments" and lists each certificate's net payment; the "Previous payments" deduction links to its total.
- Certificate Excel: "Certified by" is left blank to be filled in.
- Units are written one way everywhere (M², M³, PCS, Nº, other units in capitals); typed, imported and existing units are cleaned up automatically.

## 2.25.0

- **Final payment.** Tick *Final certificate* on a certificate: the retention held to date becomes half of the project's retention (e.g. 5% → 2.5%) of all work including VAT, so the difference is released, and the whole unrecovered advance is deducted automatically. The Excel/print certificate is titled *INTERIM PAYMENT CERTIFICATE FINAL* and is exported with the full set (Certificate, Summary, BOQ, Variation Order).
- **Retention release** (the second half, after the defects period) is a payment of its own with VAT, withholding tax and VAT withheld: *Receive retention* records it in the linked book, tax receipts settle it, and it has its own print and one-sheet Excel.
- **Completed status** with practical completion and end-of-defects dates (default +12 months). A completed project hides its reminders except the retention release, which reminds you 14 days before the end date and on the day (with a phone notification).
- Withholding tax and VAT withheld on certificates are now charged on the part that is paid; the held retention carries them when it is released.

## 2.24.3

- **Advance Excel matches the app**: the advance on the Advance Payment Certificate is worked out from the main contract with VAT (variation orders and rebate no longer change it), so the sheet and the app always show the same amount.

## 2.24.2

- The advance payment in the app keeps its withholding tax and VAT withheld (card, tax receipts, totals, printout). They are left out of the **advance Excel only**, which uses the contractor's original Certificate sheet layout.
- In the certificate and advance Excel, the *Previous payments* and *Advance repaid* tables show the certificate number (IPC-1…) for each payment and leave rows **empty** when there is no payment (no more 1st/2nd/3rd filler).

## 2.24.0

- **Advance payment is a payment of its own.** The Client section has an *Advance payment* card: advance before VAT, + VAT, net payable. No retention, withholding tax or VAT withheld on the advance. **Receive advance** records the date and amount and puts a cash-in entry in the linked book. The advance counts in *Due from client* and in Reminders until it is received.
- **Excel / print for the advance** export a single *Certificate* sheet in the same layout as the contractor's workbook, titled *Advance Payment Certificate* (no Summary, BOQ or Variation Order sheets).
- Projects that already had an advance start as “counted as received”, so none of their balances change; recording a receipt switches that off.

## 2.23.1

- Picking a contact with a phone number on an entry shows a **📞 Call** link that opens the dialer.

## 2.23.0

- **Contacts tab removed.** On an entry the Contact field is now only a picker: contacts you already saved, **app users** (people who share a book or project with you – remembered for offline use) and, on Android, your **phone book**. Existing contacts, entry links, the contact filter and the “By contact” report keep working.

## 2.22.0

- **Android Back button** now behaves the same everywhere: it closes the top sheet or dialog first (asking “Discard changes?” only if you typed something), then goes up one level (project section → project → list; other tabs → Entries; open book → books home). On the home screen the first press shows “Press Back again to exit”; the second, within 2 seconds, closes the app. On the PIN screen Back only hides the app.

## 2.21.1

- **Excel BoQ import reads real-world sheets**: misspelt headers (“Discription”, “Quntity”), “Bill No” columns, signature blocks under the table, and descriptions up to 2,000 characters (they were cut at 400). “Current Quantity” / “To date quantity” columns are imported as work done (tick box in the preview).

## 2.21.0

- **Reminders fixed**: opening a reminder no longer leaves the Reminders box on top of the project. Tapping a reminder now offers Open, Mark as paid / received (opens the payment form), Remind me again in 1 / 3 / 7 days, and Hide. Settings → "Show hidden reminders again" brings them back.
- **Phone notifications** (Android app): Settings → Phone notifications. A notification at 8:00 each morning when something is overdue or due soon, and one at 9:00 on the day a bill or client payment is due. The list for the next 14 days is refreshed whenever the app is opened and survives a restart. Needs the notification permission (Android 13+); a test button is included. Uses new permissions POST_NOTIFICATIONS and RECEIVE_BOOT_COMPLETED.
