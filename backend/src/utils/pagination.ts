export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export function normalizePagination(query: PaginationQuery) {
  const page = Math.max(1, Math.floor(Number(query.page || 1)));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit || 20))));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function buildPaginationMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
