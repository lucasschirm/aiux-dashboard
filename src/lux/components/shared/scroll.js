/** Scrolls `list`, never the page, just far enough to show `row`. Does nothing without both. */
export function scrollRowIntoList(list, row) {
  if (!list || !row) return;
  const bottom = row.offsetTop + row.offsetHeight;
  if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}
