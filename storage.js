const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const VAULT_FILE = path.join(DATA_DIR, 'vault.json');

let pgPool = null;
let usePostgres = false;
let jsonStore = { rooms: {} };

function hashPin(pin) {
  return crypto.createHash('sha256').update(String(pin || '').trim()).digest('hex');
}

function ensureJsonFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(VAULT_FILE)) {
    try {
      const raw = fs.readFileSync(VAULT_FILE, 'utf8');
      jsonStore = JSON.parse(raw);
      if (!jsonStore.rooms) jsonStore.rooms = {};
    } catch {
      jsonStore = { rooms: {} };
    }
  } else {
    fs.writeFileSync(VAULT_FILE, JSON.stringify(jsonStore, null, 2));
  }
}

function persistJson() {
  try {
    fs.writeFileSync(VAULT_FILE, JSON.stringify(jsonStore, null, 2));
  } catch (err) {
    console.error('Failed to persist vault.json:', err.message);
  }
}

async function initStorage() {
  if (process.env.DATABASE_URL) {
    try {
      const { Pool } = require('pg');
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
      });

      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS permanent_rooms (
          room_id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          pin_hash TEXT NOT NULL,
          created_by TEXT,
          created_at BIGINT NOT NULL
        );
      `);

      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS permanent_messages (
          id TEXT PRIMARY KEY,
          room_id TEXT NOT NULL REFERENCES permanent_rooms(room_id) ON DELETE CASCADE,
          type TEXT NOT NULL,
          text TEXT,
          media TEXT,
          duration TEXT,
          sender_name TEXT,
          sender_avatar TEXT,
          timestamp BIGINT NOT NULL
        );
      `);

      usePostgres = true;
      console.log('Storage initialized: PostgreSQL (Permanent Vault Persistence Active)');
      return;
    } catch (err) {
      console.error('PostgreSQL init failed, falling back to JSON:', err.message);
    }
  }

  ensureJsonFile();
  console.log('Storage initialized: Local JSON Vault (data/vault.json)');
}

async function createPermanentRoom({ roomId, title, pin, createdBy }) {
  const pinHash = hashPin(pin);
  const createdAt = Date.now();

  if (usePostgres) {
    await pgPool.query(
      'INSERT INTO permanent_rooms (room_id, title, pin_hash, created_by, created_at) VALUES ($1, $2, $3, $4, $5)',
      [roomId, title, pinHash, createdBy, createdAt]
    );
  } else {
    jsonStore.rooms[roomId] = {
      roomId,
      title,
      pinHash,
      createdBy,
      createdAt,
      messages: [],
    };
    persistJson();
  }

  return { roomId, title, createdBy, createdAt };
}

async function getPermanentRoom(roomId) {
  if (usePostgres) {
    const res = await pgPool.query('SELECT * FROM permanent_rooms WHERE room_id = $1', [roomId]);
    if (res.rows.length === 0) return null;
    const r = res.rows[0];
    return {
      roomId: r.room_id,
      title: r.title,
      pinHash: r.pin_hash,
      createdBy: r.created_by,
      createdAt: Number(r.created_at),
    };
  }
  const r = jsonStore.rooms[roomId];
  if (!r) return null;
  return {
    roomId: r.roomId,
    title: r.title,
    pinHash: r.pinHash,
    createdBy: r.createdBy,
    createdAt: r.createdAt,
  };
}

async function verifyPermanentRoom(roomId, pin) {
  const room = await getPermanentRoom(roomId);
  if (!room) return { ok: false, reason: 'not_found' };
  if (room.pinHash !== hashPin(pin)) return { ok: false, reason: 'wrong_pin' };
  return { ok: true, room };
}

async function savePermanentMessage(roomId, msg) {
  if (msg.type === 'view-once') return;

  if (usePostgres) {
    await pgPool.query(
      `INSERT INTO permanent_messages
       (id, room_id, type, text, media, duration, sender_name, sender_avatar, timestamp)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (id) DO NOTHING`,
      [
        msg.id,
        roomId,
        msg.type,
        msg.text || null,
        msg.media || null,
        msg.duration || null,
        msg.senderName || 'Partner',
        msg.senderAvatar || '💬',
        msg.timestamp || Date.now(),
      ]
    );
    await pgPool.query(
      `DELETE FROM permanent_messages
       WHERE room_id = $1 AND id NOT IN (
         SELECT id FROM permanent_messages WHERE room_id = $1 ORDER BY timestamp DESC LIMIT 400
       )`,
      [roomId]
    );
  } else {
    const r = jsonStore.rooms[roomId];
    if (!r) return;
    r.messages.push(msg);
    if (r.messages.length > 300) {
      r.messages = r.messages.slice(-300);
    }
    persistJson();
  }
}

async function getPermanentMessages(roomId) {
  if (usePostgres) {
    const res = await pgPool.query(
      'SELECT id, type, text, media, duration, sender_name, sender_avatar, timestamp FROM permanent_messages WHERE room_id = $1 ORDER BY timestamp ASC',
      [roomId]
    );
    return res.rows.map((m) => ({
      id: m.id,
      type: m.type,
      text: m.text || undefined,
      media: m.media || undefined,
      duration: m.duration || undefined,
      senderName: m.sender_name,
      senderAvatar: m.sender_avatar,
      timestamp: Number(m.timestamp),
    }));
  }
  const r = jsonStore.rooms[roomId];
  return r ? r.messages : [];
}

async function clearPermanentMessages(roomId) {
  if (usePostgres) {
    await pgPool.query('DELETE FROM permanent_messages WHERE room_id = $1', [roomId]);
  } else if (jsonStore.rooms[roomId]) {
    jsonStore.rooms[roomId].messages = [];
    persistJson();
  }
}

async function countPermanentRooms() {
  if (usePostgres) {
    const res = await pgPool.query('SELECT COUNT(*)::int AS cnt FROM permanent_rooms');
    return res.rows[0]?.cnt || 0;
  }
  return Object.keys(jsonStore.rooms).length;
}

module.exports = {
  initStorage,
  createPermanentRoom,
  getPermanentRoom,
  verifyPermanentRoom,
  savePermanentMessage,
  getPermanentMessages,
  clearPermanentMessages,
  countPermanentRooms,
};
