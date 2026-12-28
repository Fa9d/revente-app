/** Dernier événement vente_confirmee par article: [{ id, venduLe }] (dates ISO du journal). */
export function articlesVendus(events) {
  const dernier = new Map();
  for (const e of events) {
    if (e.type !== "vente_confirmee") continue;
    const id = e.payload.articleId;
    if (!dernier.has(id) || e.at > dernier.get(id)) dernier.set(id, e.at);
  }
  return [...dernier].map(([id, venduLe]) => ({ id, venduLe }));
}
