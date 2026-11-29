// Page numbers for long lists.

// `requested` comes from the address bar, so anything odd is pulled back into range
export function pageInfo(total, requested, perPage) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(pages, Math.max(1, parseInt(requested) || 1));
  return { total, page, pages, perPage, skip: (page - 1) * perPage };
}

// for lists that are already loaded in full
export function pageOf(list, requested, perPage) {
  const info = pageInfo(list.length, requested, perPage);
  return { ...info, rows: list.slice(info.skip, info.skip + perPage) };
}
