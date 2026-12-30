const { DatabaseSync } = require("node:sqlite");
const blob = require("@vercel/blob");

// One private SQLite snapshot per employer. Never use a cached copy for sessions.
async function openWorkspace(key, store = blob) {
  const path = `workspaces/${key}.sqlite`;
  const snapshot = await store.get(path, {
    access: "private",
    useCache: false,
    // Compressed downloads have a weak ETag that Blob rejects for conditional writes.
    headers: { "accept-encoding": "identity" },
  });
  const db = new DatabaseSync(":memory:");
  if (snapshot) {
    try {
      db.deserialize(new Uint8Array(await new Response(snapshot.stream).arrayBuffer()));
    } catch (err) {
      db.close();
      throw err;
    }
  }

  async function save() {
    // Create only on first registration. Later writes must match the version we read.
    await store.put(path, db.serialize(), {
      access: "private",
      addRandomSuffix: false,
      contentType: "application/octet-stream",
      ...(snapshot ? { ifMatch: snapshot.blob.etag } : { allowOverwrite: false }),
    });
  }
  return { db, save };
}

module.exports = { openWorkspace };
