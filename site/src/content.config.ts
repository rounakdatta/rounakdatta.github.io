import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { file, glob } from 'astro/loaders';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/notes' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      /** One or two sentences: the link preview and the notes list use it. */
      description: z.string().optional(),
      /** The original ASDFing post, for notes published in both places. */
      substack: z.url().optional(),
      tags: z.array(z.string()).default([]),
      /** Drafts are never built, not even at their own URL. */
      draft: z.boolean().default(false),
      cover: image().optional(),
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One line: what it is, in plain words. */
      description: z.string().optional(),
      url: z.url().optional(),
      github: z.url().optional(),
      logo: image().optional(),
      /**
       * How the logo sits in its rounded tile, required with a logo. An 'icon' is a square app icon and
       * fills it edge to edge. A 'drawing' was made for white paper, so its tile stays light at night too.
       * A 'mark' is an SVG that draws itself for both, so its tile follows the page. (There is no default:
       * an app icon left to one sat shrunk in a paper frame, and nothing looked wrong to a test.)
       */
      logoStyle: z.enum(['icon', 'drawing', 'mark']).optional(),
      /** A note on this site about the project, as a path ('/notes/godfs/'). */
      note: z.string().optional(),
      /** A page on this site that is the project (the fitness journal, the reading list). */
      internalUrl: z.string().optional(),
      /** Featured is the exception: one or two projects at most, or it says nothing. */
      featured: z.boolean().default(false),
      order: z.number().default(0),
      draft: z.boolean().default(false),
    }).refine((p) => !p.logo || p.logoStyle, {
      message: "a logo needs a logoStyle: 'icon', 'drawing' or 'mark'",
      path: ['logoStyle'],
    }),
});

const photoAlbums = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/photos' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Photos Rounak took ('by-me': prints, an album each) or photos of him ('of-me': polaroids, one set). */
      set: z.enum(['by-me', 'of-me']).default('by-me'),
      order: z.number().default(0),
      photos: z.array(
        z.object({
          src: image(),
          caption: z.string().optional(),
          /** What the photo shows, for someone who can't see it. A caption is not alt text. */
          alt: z.string().optional(),
          /**
           * Where a polaroid's square window sits on its photo, as CSS object-position: '100% 50%'
           * keeps the right of a wide photo, '50% 0%' the top of a tall one. The middle unless said.
           */
          focus: z.string().optional(),
        }),
      ),
    }),
});

const books = defineCollection({
  loader: file('src/content/books.yaml'),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      author: z.string(),
      status: z.enum(['reading', 'read', 'want']),
      finished: z.coerce.date().optional(),
      note: z.string().optional(),
      url: z.url().optional(),
      cover: image().optional(),
    }),
});

export const collections = { notes, projects, photoAlbums, books };
