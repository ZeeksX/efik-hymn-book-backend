import fs from 'node:fs';
import path from 'node:path';
import argon2 from 'argon2';
import { connectDatabase } from '../config/database';
import User from '../modules/users/user.model';
import Hymn from '../modules/hymns/hymn.model';
import Correction from '../modules/corrections/correction.model';
import { env } from '../config/env';
import { normalizeSearchText, slugify } from '../shared/utils/normalize';

interface RawEfikBook {
  hymns: Array<{
    number: number;
    title: string;
    hasChorus: boolean;
    parts: string[] | null;
    verses: Array<
      | { type: 'verse'; number: number; lines: string[]; part?: string }
      | { type: 'chorus'; lines: string[]; part?: string }
    >;
  }>;
}

const seed = async (): Promise<void> => {
  if (env.NODE_ENV === 'production') {
    throw new Error('The seed script must not run in production.');
  }

  await connectDatabase();

  await User.deleteMany({});
  await Hymn.deleteMany({});
  await Correction.deleteMany({});

  const adminPasswordHash = await argon2.hash('Admin123!');

  // Only two roles exist (admin and user); regular users do not sign in.
  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@efik.local',
    emailNormalized: 'admin@efik.local',
    passwordHash: adminPasswordHash,
    role: 'admin',
    status: 'active',
    emailVerified: true,
  });

  const dataPath = path.resolve(__dirname, '../../data/efik-hymns.json');
  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf-8')) as RawEfikBook;

  const docs = raw.hymns.map((h) => {
    const verses = h.verses
      .filter((b): b is { type: 'verse'; number: number; lines: string[]; part?: string } => b.type === 'verse')
      .map((v) => ({
        number: v.number,
        lines: v.lines,
        ...(v.part ? { part: v.part } : {}),
      }));

    const chorusBlock = h.verses.find((b) => b.type === 'chorus');
    const allText = [
      h.title,
      ...verses.flatMap((v) => v.lines),
      ...(chorusBlock?.lines ?? []),
    ].join(' ');

    return {
      number: h.number,
      title: h.title,
      slug: slugify(`${h.number} ${h.title}`),
      hasChorus: Boolean(h.hasChorus),
      parts: h.parts,
      verses,
      ...(chorusBlock ? { chorus: { label: 'Chorus', lines: chorusBlock.lines } } : {}),
      status: 'published' as const,
      searchTitle: normalizeSearchText(h.title),
      searchText: normalizeSearchText(allText),
      createdBy: admin._id,
      updatedBy: admin._id,
    };
  });

  await Hymn.insertMany(docs);

  console.log(`Seeded admin user and ${docs.length} Efik hymns successfully.`);
  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
