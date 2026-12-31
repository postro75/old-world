import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const edition = z.object({
  archiveId: z.string(),
  title: z.string(),
  year: z.number().nullable(),
  detailsUrl: z.string(),
  pdfUrl: z.string(),
  pdfMb: z.number().nullable(),
  basis: z.string(),
});
const polishEdition = z.object({
  title: z.string(),
  publisher: z.string(),
  year: z.number().nullable(),
  bnRecord: z.string(),
});
const downloaded = z.object({
  title: z.string(),
  year: z.number().nullable(),
  pages: z.number().nullable(),
  openingNote: z.string(),
});

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: z.object({
    title: z.string(),
    originalTitle: z.string(),
    culture: z.enum(['grecja', 'rzym']),
    genre: z.string(),
    yearLabel: z.string(),
    yearApprox: z.number().nullable(),
    datingCertainty: z.string(),
    preservation: z.string(),
    type: z.enum(['kanon', 'dodatek', 'filozof']),
    authorName: z.string(),
    authorSlug: z.string().nullable(),
    editions: z.array(edition),
    polishEditions: z.array(polishEdition),
    downloaded: downloaded.nullable(),
  }),
});

const persons = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/persons' }),
  schema: z.object({
    name: z.string(),
    years: z.string(),
    culture: z.enum(['grecja', 'rzym']),
    school: z.string(),
    bioCertainty: z.enum(['zrodlowa', 'tradycja']),
    mainWorks: z.string(),
  }),
});

export const collections = { works, persons };
