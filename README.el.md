# Disney+ TV για Linux

Η αυθεντική τηλεοπτική διεπαφή του Disney+, δυναμικά από την υπηρεσία, σε ανεξάρτητο Linux host.

**Λειτουργικό preview αναπαραγωγής.** Σύνδεση, προφίλ και κατάλογος λειτουργούν στην ελεγμένη υλοποίηση Linux. Το *Deadpool & Wolverine* έπαιξε με εικόνα και ήχο, με μετρημένο stream έως **1280×720**. **1080p και 4K δεν έχουν επιβεβαιωθεί.**

[English](README.md) · [Όλα τα apps](https://github.com/SteamDeckConsoleAPPS) · [Releases](https://github.com/SteamDeckConsoleAPPS/DisneyPlus-TV-Linux/releases)

<!-- release-status:start -->
**AppImage:** [Λήψη 0.1.0-preview.2](https://github.com/SteamDeckConsoleAPPS/DisneyPlus-TV-Linux/releases/tag/v0.1.0-preview.2) για Linux x86_64. Το release περιλαμβάνει το αρχείο, τις πληροφορίες build, το υλικό πηγών του runtime και SHA-256 checksums. Οι έλεγχοι πακέτου ολοκληρώθηκαν· η αναπαραγωγή σε πραγματικό Steam Deck παραμένει χωριστή δοκιμή.
<!-- release-status:end -->

## Δυνατότητες

- Αυθεντικές TV οθόνες, προφίλ, κατάλογος και artwork της υπηρεσίας.
- Native content-security runtime με κανονική προετοιμασία playback components.
- Προσαρμογή συμβατότητας AAC από την ελεγμένη υλοποίηση αναπαραγωγής.
- Αναλογικό TV layout, αλλαγή μεγέθους παραθύρου και fullscreen με F11.
- Ιδιωτική τοπική συνεδρία, χωρίς ενσωματωμένο λογαριασμό ή αντιγραμμένη TV πιστοποίηση.

## Εικόνες εφαρμογής

<table>
<tr><td width="50%"><img src="docs/screenshots/disney-tv-welcome.png" alt="Αυθεντικό Disney+ TV welcome." width="480" /><br />Αυθεντικό Disney+ TV welcome.</td><td width="50%"><img src="docs/screenshots/disney-tv-home.png" alt="Αυθεντική αρχική Disney+ TV μετά τη σύνδεση." width="480" /><br />Αυθεντική αρχική Disney+ TV μετά τη σύνδεση.</td></tr>
<tr><td width="50%"><img src="docs/screenshots/disney-tv-playback.png" alt="Πραγματικό καρέ από τη δοκιμή αναπαραγωγής με συμβατό AAC." width="480" /><br />Πραγματικό καρέ από τη δοκιμή αναπαραγωγής με συμβατό AAC.</td></tr>
</table>

## Δοκιμή σε Steam Deck / Linux

Κατέβασε το AppImage από τα Releases όταν υπάρχει ελεγμένο asset, κάνε το εκτελέσιμο και άνοιξέ το πρώτα στο Desktop Mode. Πρόσθεσέ το στο Steam ως native Linux non-Steam game, **χωρίς Proton**. Ακολούθησε τις κανονικές οθόνες σύνδεσης της υπηρεσίας. Για το πρώτο setup χρειάζεται internet· ορισμένα playback runtimes ζητούν μία επανεκκίνηση.

Αν δεν υπάρχει FUSE, το `--appimage-extract-and-run` είναι η εναλλακτική των AppImages που το υποστηρίζουν. Κράτησε ενεργό το sandbox. Η φυσική δοκιμή κάθε app/έκδοσης/handheld παραμένει ξεχωριστή από την επιβεβαίωση λειτουργίας σε development PC.

## Χειρισμός

D-pad / αριστερός μοχλός → βελάκια · A → Enter · B → πίσω όπου υποστηρίζεται · F11 → fullscreen. Η συμπεριφορά φυσικού χειριστηρίου εξαρτάται από app και build.

## Έλεγχοι και όρια

Στον development host επιβεβαιώθηκαν μεγιστοποίηση, F11 fullscreen και επιστροφή σε μεγιστοποιημένο παράθυρο. Οι διαστάσεις UI είναι διαφορετική μέτρηση από την ανάλυση του βίντεο. Πλήρης κατάλογος, κάθε συνδυασμός υποτίτλων/ήχου και φυσικό Steam Deck παραμένουν ανεπιβεβαίωτα. Η υπηρεσία μπορεί να αλλάξει το UI ανεξάρτητα από τον host.

[Playback](docs/PLAYBACK.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Roadmap](docs/ROADMAP.md)

<details>
<summary>Ανάπτυξη από τον πηγαίο κώδικα</summary>

```sh
npm ci
npm test
npm run check
npm start
npm run build:appimage
```

Ο δημοσιευμένος κώδικας περιλαμβάνει πλέον το runtime αναπαραγωγής, την προσαρμογή AAC και την αναλογική διάταξη παραθύρου της λειτουργικής υλοποίησης. Η προσαρμογή ενεργοποιείται μόνο για το runtime και το codec build που έχουν μετρηθεί. Οι έλεγχοι κώδικα και πακέτου ολοκληρώθηκαν· η καθαρή εγκατάσταση και η αναπαραγωγή σε πραγματικό Steam Deck χρειάζονται ακόμη δοκιμή.

</details>

## Credits και άδεια

Ο host διατίθεται με [MIT](LICENSE) και χρησιμοποιεί [Electron](https://www.electronjs.org/). Disney+, διεπαφή και artwork ανήκουν στους αντίστοιχους δικαιούχους. Ανεξάρτητο project διαλειτουργικότητας, χωρίς επίσημη σχέση με τη Disney.
