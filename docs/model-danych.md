# Model danych Old World

Decyzje zamrożone na etapie wdrożenia (fazy 0–1 planu):

- Źródłem prawdy jest treść w repozytorium: Markdown w Content Collections (Astro) z frontmatterem walidowanym schematem Zod.
- Baza SQLite jest materiałalizowana przy budowaniu (`scripts/build-db.mjs`, plik `data/oldworld.sqlite`, ignorowana przez git) ze schematu `db/schema.sql`. Nie używamy pakietu `@astrojs/db` — został usunięty w Astro v7; stosujemy bezpośredni dostęp przez `node:sqlite`.
- Baza jest budowana z frontmatteru i CSV (`zrodla/zrodla.csv`, `zrodla/polskie-wydania.csv`), więc jest odtwarzalna z czystego klona.

## Encje

### works (dzieła)

| Pole | Znaczenie |
|---|---|
| `slug` | stabilny identyfikator (nazwa pliku) |
| `title` / `originalTitle` | tytuł polski / oryginalny |
| `culture` | `grecja` \| `rzym` |
| `genre` | gatunek (tekst, faseta) |
| `yearLabel` | data powstania słownie, jak na karcie |
| `yearApprox` | rok przybliżony (ujemny = p.n.e.), pierwszy rok zakresu |
| `datingCertainty` | `przybliżona` (domyślnie) \| `sporowa` — gdy karta wprost sygnalizuje spór |
| `preservation` | stan zachowania tekstu |
| `type` | `kanon` \| `dodatek` \| `filozof` |

### persons (osoby: autorzy i filozofowie)

Pola: `slug`, `name`, `years`, `culture`, `school`, `bioCertainty` (`zrodlowa` | `tradycja` — gdy biografia opiera się na późnej tradycji/anegdotach), `mainWorks` (tekst z listy filozofów, bez linków). Relacja `persons_works` łączy osoby z dziełami przez pole `authorSlug` we froncie dzieła (null, gdy autor nie jest w rejestrze filozofów).

### editions (wydania źródłowe, archive.org)

Pola: `workSlug`, `archiveId`, `title`, `year`, `detailsUrl`, `pdfUrl`, `pdfMb`, `basis` (`domena publiczna (wydanie do 1929)`).

### polish_editions (przykłady wydań polskich wg BN)

Pola: `workSlug`, `title`, `publisher`, `year`, `bnRecordUrl` (szkielet adresu rekordu BN). Brak rekordu = brak wpisu (12 dzieł kanonu); szablon pokazuje wtedy informację o braku zweryfikowanego wydania.

### sources (źródła pomocnicze)

Osobny zbiór nie jest wymagany na start: każde źródło zewnętrzne (archive.org, BN, Perseus) jest przypisane do dzieła w `editions`/`polish_editions` wraz z adresem. Kolumna czasu dostępu wynika z daty buildu repozytorium.

## Konwencje pewności

- Datowanie dzieł jest wszędzie przybliżone; `sporowa` tylko tam, gdzie karta wprost mówi o sporze autorstwa/datowania.
- Biografia `tradycja`: tekst filozofa zawiera sygnały późnej tradycji (Diogenes Laertios, anegdoty, „według tradycji”, „przypisuje się”).
