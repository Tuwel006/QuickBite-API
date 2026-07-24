import { SelectQueryBuilder } from 'typeorm';

export async function paginate<T>(
  qb: SelectQueryBuilder<T>,
  page = 1,
  limit = 20,
) {
  const skip = (page - 1) * limit;
  const [items, total] = await qb.take(limit).skip(skip).getManyAndCount();
  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}
