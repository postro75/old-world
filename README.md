# Old World — kanon dzieł starożytnej Grecji i Rzymu

Strona i baza danych kanonu: 85 kart dzieł (70 kanonu, 12 z dodatków, 3 filozoficzne), 33 autorów i filozofów z biografiami, wydania źródłowe z archive.org oraz przykłady polskich wydań z katalogu Biblioteki Narodowej.

Publikacja: https://postro75.github.io/old-world/ (budowana przez GitHub Actions z katalogu `dist/`).

## Architektura

- **Treść (źródło prawdy):** Markdown z frontmatterem w `src/content/works/` i `src/content/persons/`, walidowane schematem Zod w `src/content.config.ts`. Model danych opisuje `docs/model-danych.md`.
- **Baza danych pod spodem:** przy budowaniu `scripts/build-db.mjs` materializuje treść do SQLite (`data/oldworld.sqlite`, generowana — poza gitem) wg `db/schema.sql`. Strona główna pokazuje agregacje prosto z bazy.
- **Prezentacja:** Astro (SSG). Szablony: home z fasetami, lista dzieł z filtrami, karty dzieł i autorów, interaktywna oś czasu, wyszukiwanie Pagefind (indeks budowany po `astro build`).
- **Dane źródłowe:** `zrodla/zrodla.csv` (wydania archive.org) i `zrodla/polskie-wydania.csv` (wydania BN) — kontekst historyczny migracji; bieżące dane żyją we frontmatterze kart.

## Budowanie lokalnie

```bash
npm install
npm run build    # SQLite + Astro + indeks Pagefind -> dist/
npm run preview  # podgląd zbudowanej strony
npm run dev      # tryb developerski Astro
```

Uwaga: `scripts/etl.mjs` to jednorazowy skrypt migracyjny z dawnego układu kart (foldery `grecja/`, `rzym/` itd., usunięte po migracji — historia w gicie). Nie jest częścią builda; raport z migracji jest w `docs/raport-etl.md`.

## Dodawanie dzieła

Utwórz plik `src/content/works/<slug>.md` z frontmatterem zgodnym ze schematem w `src/content.config.ts` (pola: title, originalTitle, culture, genre, yearLabel, yearApprox, datingCertainty, preservation, type, authorName, authorSlug, editions, polishEditions, downloaded) i sekcjami `## Treść`, `## Kontekst historyczny`, `## Dlaczego ważne`. Osobę dopisz w `src/content/persons/` i podepnij ją w `authorSlug` dzieła.
