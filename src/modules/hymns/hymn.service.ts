import Category from '../categories/category.model';
import Hymn from './hymn.model';
import { NotFoundError } from '../../shared/errors';
import { normalizeSearchText, slugify } from '../../shared/utils/normalize';

interface ListHymnFilters {
  page: number;
  limit: number;
  category?: string;
  letter?: string;
  sort: 'number' | 'title' | 'createdAt' | 'updatedAt';
  order: 'asc' | 'desc';
}

const buildHymnListQuery = async (filters: ListHymnFilters) => {
  const query: Record<string, unknown> = { status: 'published' };

  if (filters.category) {
    const category = await Category.findOne({ slug: filters.category }).select('_id');
    if (category) {
      query.category = category._id;
    }
  }

  if (filters.letter) {
    query.title = { $regex: `^${filters.letter}`, $options: 'i' };
  }

  return query;
};

export const listHymns = async (filters: ListHymnFilters) => {
  const query = await buildHymnListQuery(filters);
  const sortField = filters.sort === 'title' ? 'title' : filters.sort;
  const sortDirection = filters.order === 'desc' ? -1 : 1;

  const [items, total] = await Promise.all([
    Hymn.find(query)
      .sort({ [sortField]: sortDirection, number: 1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .select('number title slug category tags verses')
      .lean(),
    Hymn.countDocuments(query),
  ]);

  return {
    items: items.map((hymn) => ({
      id: String(hymn._id),
      number: hymn.number,
      title: hymn.title,
      slug: hymn.slug,
      category: hymn.category,
      tags: hymn.tags,
      firstLine: hymn.verses?.[0]?.lines?.[0] ?? '',
    })),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
};

export const getHymnByNumber = async (number: number) => {
  const hymn = await Hymn.findOne({ number, status: 'published' }).populate('category', 'name slug').lean();

  if (!hymn) {
    throw new NotFoundError('The requested hymn could not be found.', 'HYMN_NOT_FOUND');
  }

  return {
    id: String(hymn._id),
    number: hymn.number,
    title: hymn.title,
    slug: hymn.slug,
    alternateTitle: hymn.alternateTitle,
    category: hymn.category,
    verses: hymn.verses,
    chorus: hymn.chorus,
    tags: hymn.tags,
    language: hymn.language,
    translation: hymn.translation,
    metadata: hymn.metadata,
    status: hymn.status,
  };
};

export const getRandomHymn = async () => {
  const hymn = await Hymn.findOne({ status: 'published' }).sort({ number: 1 }).skip(Math.floor(Math.random() * (await Hymn.countDocuments({ status: 'published' })))) .lean();

  if (!hymn) {
    throw new NotFoundError('No published hymns are available.', 'HYMN_NOT_FOUND');
  }

  return getHymnByNumber(hymn.number);
};

export const relatedHymns = async (number: number) => {
  const current = await Hymn.findOne({ number }).select('_id category title').lean();
  if (!current) {
    throw new NotFoundError('The requested hymn could not be found.', 'HYMN_NOT_FOUND');
  }

  return Hymn.find({ category: current.category, status: 'published', _id: { $ne: current._id } })
    .sort({ number: 1 })
    .limit(5)
    .select('number title slug')
    .lean();
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const searchHymns = async (query: string) => {
  const normalized = normalizeSearchText(query).trim();
  if (!normalized) {
    return [];
  }

  const numberValue = Number(normalized);
  const conditions: Record<string, unknown>[] = [];

  if (Number.isFinite(numberValue)) {
    conditions.push({ number: numberValue, status: 'published' });
  }

  conditions.push({ searchTitle: normalized, status: 'published' });
  conditions.push({ searchTitle: { $regex: `^${escapeRegex(normalized)}`, $options: 'i' }, status: 'published' });
  conditions.push({ searchTitle: { $regex: escapeRegex(normalized), $options: 'i' }, status: 'published' });
  conditions.push({ searchText: { $regex: escapeRegex(normalized), $options: 'i' }, status: 'published' });
  conditions.push({ tags: { $regex: escapeRegex(normalized), $options: 'i' }, status: 'published' });

  const results = await Hymn.find({ $or: conditions }).sort({ number: 1 }).limit(20).lean();

  return results.map((hymn) => ({
    id: String(hymn._id),
    number: hymn.number,
    title: hymn.title,
    slug: hymn.slug,
    category: hymn.category,
    score: 1,
  }));
};

interface RawVerseOrChorusBlock {
  type?: 'verse' | 'chorus';
  number?: number;
  lines: string[];
  part?: string;
}

const normalizeHymnPayload = (payload: Record<string, unknown>) => {
  const title = String(payload.title ?? '').trim();
  const number = Number(payload.number);
  const rawBlocks = (payload.verses as RawVerseOrChorusBlock[] | undefined) ?? [];

  const verses: { number: number; lines: string[]; part?: string }[] = [];
  let chorus: { label?: string; lines: string[] } | undefined = payload.chorus as
    | { label?: string; lines: string[] }
    | undefined;

  let verseCounter = 1;
  for (const block of rawBlocks) {
    if (block.type === 'chorus') {
      chorus = { label: 'Chorus', lines: block.lines };
    } else {
      verses.push({
        number: block.number ?? verseCounter,
        lines: block.lines,
        ...(block.part ? { part: block.part } : {}),
      });
      verseCounter += 1;
    }
  }

  const allLines = [
    title,
    ...verses.flatMap((v) => v.lines),
    ...(chorus?.lines ?? []),
  ];

  return {
    number,
    title,
    slug: slugify(`${number} ${title}`),
    hasChorus: Boolean(payload.hasChorus ?? chorus),
    parts: (payload.parts as string[] | null | undefined) ?? null,
    verses,
    ...(chorus ? { chorus } : { chorus: undefined }),
    status: (payload.status as 'draft' | 'published' | 'archived' | undefined) ?? 'published',
    searchTitle: normalizeSearchText(title),
    searchText: normalizeSearchText(allLines.join(' ')),
  };
};

export const createHymn = async (payload: Record<string, unknown>, userId?: string) => {
  const normalized = normalizeHymnPayload(payload);
  const existing = await Hymn.findOne({ number: normalized.number });
  if (existing) {
    throw new Error(`Hymn ${normalized.number} already exists`);
  }

  const hymn = await Hymn.create({
    ...normalized,
    createdBy: userId,
    updatedBy: userId,
  });

  return hymn;
};

export const upsertHymnByNumber = async (
  number: number,
  payload: Record<string, unknown>,
  userId?: string,
) => {
  const normalized = normalizeHymnPayload({ ...payload, number });
  const hymn = await Hymn.findOneAndUpdate(
    { number },
    {
      $set: {
        ...normalized,
        updatedBy: userId,
      },
      $setOnInsert: {
        createdBy: userId,
      },
    },
    { new: true, upsert: true, runValidators: true },
  );

  return hymn;
};

export const deleteHymnByNumber = async (number: number) => {
  const deleted = await Hymn.findOneAndDelete({ number });
  if (!deleted) {
    throw new NotFoundError('The requested hymn could not be found.', 'HYMN_NOT_FOUND');
  }
  return { number };
};
