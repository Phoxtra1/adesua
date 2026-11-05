// Locally persisted portfolio/saved items for practical studio evidence.
const KEY = "adesua_saved_items";
export function addSavedItem(item: Record<string, unknown>) {
  const list = JSON.parse(localStorage.getItem(KEY) || "[]");
  list.unshift({ ...item, savedAt: new Date().toISOString() });
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
}
