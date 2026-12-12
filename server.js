const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');
const storage = require('./storage');

const app = express();
const server = http.createServer(app);

const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : '*';

app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true,
  })
);

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', async (req, res) => {
  const savedVaults = await storage.countPermanentRooms();
  res.json({
    status: 'ok',
    service: 'whisperselling.xyz',
    version: '3.0.0',
    online: io.engine.clientsCount,
    activeRooms: activeRooms.size,
    savedVaults,
    creator: 'https://t.me/Be5ng',
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  maxHttpBufferSize: 16 * 1024 * 1024,
  pingTimeout: 60000,
  pingInterval: 25000,
});

/**
 * activeRooms: Map<roomId, {
 *   type: 'couple' | 'permanent' | 'timer' | 'onetime' | 'random',
 *   title: string,
 *   passcode?: string,
 *   noSs?: boolean,
 *   members: Set<socketId>,
 *   locked?: boolean,
 *   durationMin?: number,
 *   expiresAt?: number,
 *   timerHandle?: NodeJS.Timeout
 * }>
 */
const activeRooms = new Map();
const burnedCodes = new Set();
const userRoom = new Map();
const userProfile = new Map();
let randomQueue = [];

function generateCode(prefix = '', len = 5) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = prefix;
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  if (activeRooms.has(out) || burnedCodes.has(out)) {
    return generateCode(prefix, len);
  }
  return out;
}

function sanitizeProfile(profile = {}) {
  const name = String(profile.name || '').trim().slice(0, 24) || 'Guest';
  const avatar = String(profile.avatar || '⛵').trim().slice(0, 4) || '⛵';
  const vibe = String(profile.vibe || '🌊 Calm & Private').trim().slice(0, 28) || '🌊 Calm & Private';
  return { name, avatar, vibe };
}

async function broadcastStats() {
  let coupleSuiteCount = 0;
  let timerVanishCount = 0;
  let randomActiveCount = 0;

  for (const r of activeRooms.values()) {
    if (r.type === 'couple' || r.type === 'permanent') coupleSuiteCount++;
    else if (r.type === 'timer' || r.type === 'onetime') timerVanishCount++;
    else if (r.type === 'random') randomActiveCount++;
  }

  const totalSavedVaults = await storage.countPermanentRooms();

  io.emit('dashboard-stats', {
    online: io.engine.clientsCount,
    activeRooms: activeRooms.size,
    coupleSuiteCount,
    timerVanishCount,
    randomActiveCount,
    randomWaiting: randomQueue.length,
    totalSavedVaults,
  });
}

function removeFromQueue(socketId) {
  randomQueue = randomQueue.filter((id) => id !== socketId);
}

function getPartner(roomId, mySocketId) {
  const room = activeRooms.get(roomId);
  if (!room) return null;
  for (const id of room.members) {
    if (id !== mySocketId) {
      return { id, ...(userProfile.get(id) || sanitizeProfile()) };
    }
  }
  return null;
}

function clearRoomTimer(room) {
  if (room && room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
}

function scheduleTimerExpiry(roomId) {
  const room = activeRooms.get(roomId);
  if (!room || room.type !== 'timer' || !room.expiresAt) return;
  clearRoomTimer(room);

  const msLeft = Math.max(0, room.expiresAt - Date.now());
  room.timerHandle = setTimeout(() => {
    const target = activeRooms.get(roomId);
    if (!target) return;
    burnedCodes.add(roomId);
    io.to(roomId).emit('timer-expired', {
      message: '⏳ Timer hit 00:00! Room & all messages vanished into the mist.',
    });
    for (const memberId of target.members) {
      const mSock = io.sockets.sockets.get(memberId);
      if (mSock) mSock.leave(roomId);
      userRoom.delete(memberId);
    }
    activeRooms.delete(roomId);
    broadcastStats();
  }, msLeft);
}

function leaveCurrentRoom(socket, notifyPartner = true, forceBurn = false) {
  removeFromQueue(socket.id);
  const roomId = userRoom.get(socket.id);
  if (!roomId) return;

  const room = activeRooms.get(roomId);
  socket.leave(roomId);
  userRoom.delete(socket.id);

  if (room) {
    room.members.delete(socket.id);

    // One-time vanish room self-destruction
    if (room.type === 'onetime' && (forceBurn || room.locked || room.members.size === 0)) {
      burnedCodes.add(roomId);
      if (notifyPartner && room.members.size > 0) {
        socket.to(roomId).emit('room-burned', {
          message: forceBurn
            ? '🔥 Room burned by your partner. Everything vanished permanently!'
            : '🔥 Partner left the One-Time Room. Session self-destructed.',
        });
        for (const memberId of room.members) {
          const mSock = io.sockets.sockets.get(memberId);
          if (mSock) mSock.leave(roomId);
          userRoom.delete(memberId);
        }
      }
      activeRooms.delete(roomId);
      broadcastStats();
      return;
    }

    // Force-burn on Timer Room
    if (room.type === 'timer' && forceBurn) {
      clearRoomTimer(room);
      burnedCodes.add(roomId);
      if (notifyPartner && room.members.size > 0) {
        socket.to(roomId).emit('room-burned', {
          message: '🔥 Timer Room was ended & wiped early by your partner.',
        });
        for (const memberId of room.members) {
          const mSock = io.sockets.sockets.get(memberId);
          if (mSock) mSock.leave(roomId);
          userRoom.delete(memberId);
        }
      }
      activeRooms.delete(roomId);
      broadcastStats();
      return;
    }

    if (notifyPartner) {
      socket.to(roomId).emit('partner-left', {
        roomType: room.type,
        message: 'Partner left the chat.',
      });
    }

    if (room.members.size === 0) {
      clearRoomTimer(room);
      activeRooms.delete(roomId);
    }
  }
  broadcastStats();
}

io.on('connection', (socket) => {
  userProfile.set(socket.id, sanitizeProfile());
  broadcastStats();

  socket.on('register-profile', (profile) => {
    userProfile.set(socket.id, sanitizeProfile(profile));
    socket.emit('profile-registered', userProfile.get(socket.id));
    broadcastStats();
  });

  // ==================== 1. INSTANT COUPLE ROOM ====================
  socket.on('create-couple-room', ({ profile } = {}) => {
    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    const code = generateCode('CPL-', 5);
    activeRooms.set(code, {
      type: 'couple',
      title: 'Couple Room',
      members: new Set([socket.id]),
    });
    userRoom.set(socket.id, code);
    socket.join(code);

    socket.emit('room-created', {
      roomId: code,
      type: 'couple',
      title: 'Couple Room',
    });
    broadcastStats();
  });

  socket.on('join-couple-room', ({ roomId, profile } = {}) => {
    const code = String(roomId || '').trim().toUpperCase();
    if (!code) return socket.emit('room-error', { message: 'Enter a valid Couple Room code.' });

    const room = activeRooms.get(code);
    if (!room || room.type !== 'couple') {
      return socket.emit('room-error', { message: 'Couple Room not found. Check the code.' });
    }
    if (room.members.has(socket.id)) return;
    if (room.members.size >= 2) {
      return socket.emit('room-error', { message: 'This Couple Room is full (Max 2).' });
    }

    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    room.members.add(socket.id);
    userRoom.set(socket.id, code);
    socket.join(code);

    const partner = getPartner(code, socket.id);
    const me = userProfile.get(socket.id);

    socket.emit('room-joined', {
      roomId: code,
      type: 'couple',
      title: 'Couple Room',
      partner,
    });
    socket.to(code).emit('partner-joined', { roomId: code, partner: me });
    broadcastStats();
  });

  // ==================== 2. PERMANENT COUPLE VAULT ====================
  socket.on('create-permanent-room', async ({ title, pin, profile } = {}) => {
    const cleanTitle = String(title || '').trim().slice(0, 32) || 'Our Forever Vault';
    const cleanPin = String(pin || '').trim().slice(0, 16);
    if (cleanPin.length < 4) {
      return socket.emit('room-error', { message: 'Vault PIN must be at least 4 characters.' });
    }

    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));
    const me = userProfile.get(socket.id);

    const code = generateCode('PRM-', 5);
    try {
      await storage.createPermanentRoom({
        roomId: code,
        title: cleanTitle,
        pin: cleanPin,
        createdBy: me.name,
      });

      activeRooms.set(code, {
        type: 'permanent',
        title: cleanTitle,
        members: new Set([socket.id]),
      });
      userRoom.set(socket.id, code);
      socket.join(code);

      socket.emit('room-created', {
        roomId: code,
        type: 'permanent',
        title: cleanTitle,
        history: [],
      });
      broadcastStats();
    } catch (err) {
      console.error(err);
      socket.emit('room-error', { message: 'Failed to create Permanent Vault.' });
    }
  });

  socket.on('join-permanent-room', async ({ roomId, pin, profile } = {}) => {
    const code = String(roomId || '').trim().toUpperCase();
    const cleanPin = String(pin || '').trim();
    if (!code || !cleanPin) {
      return socket.emit('room-error', { message: 'Enter both Vault Code and Secret PIN.' });
    }

    try {
      const check = await storage.verifyPermanentRoom(code, cleanPin);
      if (!check.ok) {
        return socket.emit('room-error', {
          message: check.reason === 'not_found' ? 'Vault not found.' : 'Incorrect Vault PIN.',
        });
      }

      let active = activeRooms.get(code);
      if (active && !active.members.has(socket.id) && active.members.size >= 2) {
        return socket.emit('room-error', { message: 'Both couple slots are already active in this Vault.' });
      }

      leaveCurrentRoom(socket);
      if (profile) userProfile.set(socket.id, sanitizeProfile(profile));
      const me = userProfile.get(socket.id);

      if (!active) {
        active = {
          type: 'permanent',
          title: check.room.title,
          members: new Set([socket.id]),
        };
        activeRooms.set(code, active);
      } else {
        active.members.add(socket.id);
      }

      userRoom.set(socket.id, code);
      socket.join(code);

      const history = await storage.getPermanentMessages(code);
      const partner = getPartner(code, socket.id);

      socket.emit('room-joined', {
        roomId: code,
        type: 'permanent',
        title: check.room.title,
        partner,
        history,
      });

      if (partner) {
        socket.to(code).emit('partner-joined', { roomId: code, partner: me });
      }
      broadcastStats();
    } catch (err) {
      console.error(err);
      socket.emit('room-error', { message: 'Could not unlock Vault.' });
    }
  });

  socket.on('clear-permanent-history', async () => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    const room = activeRooms.get(roomId);
    if (!room || room.type !== 'permanent') return;
    await storage.clearPermanentMessages(roomId);
    io.to(roomId).emit('permanent-history-cleared', {
      by: (userProfile.get(socket.id) || {}).name || 'Partner',
    });
  });

  // ==================== 3. TIMER ROOM (COUNTDOWN AUTO-VANISH) ====================
  socket.on('create-timer-room', ({ minutes, passcode, noSs, profile } = {}) => {
    const mins = Math.max(1, Math.min(180, parseInt(minutes, 10) || 15));
    const cleanPass = String(passcode || '').trim().slice(0, 16);

    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    const code = generateCode('TMR-', 5);
    const expiresAt = Date.now() + mins * 60 * 1000;

    activeRooms.set(code, {
      type: 'timer',
      title: `Timer Room (${mins}m)`,
      passcode: cleanPass || undefined,
      noSs: Boolean(noSs),
      durationMin: mins,
      expiresAt,
      members: new Set([socket.id]),
    });
    userRoom.set(socket.id, code);
    socket.join(code);
    scheduleTimerExpiry(code);

    socket.emit('room-created', {
      roomId: code,
      type: 'timer',
      title: `Timer Room (${mins}m)`,
      passcode: cleanPass || '',
      noSs: Boolean(noSs),
      expiresAt,
      durationMin: mins,
    });
    broadcastStats();
  });

  socket.on('join-timer-room', ({ roomId, passcode, profile } = {}) => {
    const code = String(roomId || '').trim().toUpperCase();
    const pass = String(passcode || '').trim();

    if (burnedCodes.has(code)) {
      return socket.emit('room-error', { message: '⏳ This Timer Room has already expired.' });
    }

    const room = activeRooms.get(code);
    if (!room || room.type !== 'timer') {
      return socket.emit('room-error', { message: 'Timer Room not found or already expired.' });
    }
    if (room.members.has(socket.id)) return;
    if (room.members.size >= 2) {
      return socket.emit('room-error', { message: 'This Timer Room is full (Max 2).' });
    }
    if (room.passcode && room.passcode !== pass) {
      return socket.emit('room-error', { message: 'Wrong passcode for this Timer Room.' });
    }

    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    room.members.add(socket.id);
    userRoom.set(socket.id, code);
    socket.join(code);

    const partner = getPartner(code, socket.id);
    const me = userProfile.get(socket.id);

    socket.emit('room-joined', {
      roomId: code,
      type: 'timer',
      title: room.title,
      noSs: room.noSs,
      expiresAt: room.expiresAt,
      durationMin: room.durationMin,
      partner,
    });

    socket.to(code).emit('partner-joined', { roomId: code, partner: me });
    broadcastStats();
  });

  socket.on('extend-timer', ({ extraMinutes } = {}) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    const room = activeRooms.get(roomId);
    if (!room || room.type !== 'timer') return;

    const add = Math.max(1, Math.min(30, parseInt(extraMinutes, 10) || 5));
    room.expiresAt = Math.max(Date.now(), room.expiresAt) + add * 60 * 1000;
    scheduleTimerExpiry(roomId);

    const me = userProfile.get(socket.id) || sanitizeProfile();
    io.to(roomId).emit('timer-extended', {
      expiresAt: room.expiresAt,
      addedMinutes: add,
      by: me.name,
    });
  });

  // ==================== 4. ONE-TIME NO-SS VANISH ROOM ====================
  socket.on('create-onetime-room', ({ passcode, profile } = {}) => {
    const cleanPass = String(passcode || '').trim().slice(0, 16);
    if (cleanPass.length < 3) {
      return socket.emit('room-error', { message: 'Set a secret passcode (min 3 characters).' });
    }

    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    const code = generateCode('OT-', 5);
    activeRooms.set(code, {
      type: 'onetime',
      title: 'One-Time Vanish Room',
      passcode: cleanPass,
      noSs: true,
      members: new Set([socket.id]),
      locked: false,
    });
    userRoom.set(socket.id, code);
    socket.join(code);

    socket.emit('room-created', {
      roomId: code,
      type: 'onetime',
      title: 'One-Time Vanish Room',
      passcode: cleanPass,
      noSs: true,
    });
    broadcastStats();
  });

  socket.on('join-onetime-room', ({ roomId, passcode, profile } = {}) => {
    const code = String(roomId || '').trim().toUpperCase();
    const pass = String(passcode || '').trim();

    if (burnedCodes.has(code)) {
      return socket.emit('room-error', { message: '🔥 This One-Time Room already self-destructed.' });
    }

    const room = activeRooms.get(code);
    if (!room || room.type !== 'onetime') {
      return socket.emit('room-error', { message: 'One-Time Room not found or expired.' });
    }
    if (room.locked || room.members.size >= 2) {
      return socket.emit('room-error', { message: 'This One-Time Room is already locked (Max 2).' });
    }
    if (room.passcode !== pass) {
      return socket.emit('room-error', { message: 'Wrong room passcode!' });
    }

    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    room.members.add(socket.id);
    room.locked = true;
    userRoom.set(socket.id, code);
    socket.join(code);

    const partner = getPartner(code, socket.id);
    const me = userProfile.get(socket.id);

    socket.emit('room-joined', {
      roomId: code,
      type: 'onetime',
      title: 'One-Time Vanish Room',
      noSs: true,
      partner,
    });
    socket.to(code).emit('partner-joined', { roomId: code, partner: me });
    broadcastStats();
  });

  socket.on('burn-room', () => {
    leaveCurrentRoom(socket, true, true);
  });

  socket.on('ss-alert', ({ reason }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    const room = activeRooms.get(roomId);
    if (!room || !room.noSs) return;
    const me = userProfile.get(socket.id) || sanitizeProfile();
    socket.to(roomId).emit('ss-alert', {
      user: me.name,
      reason: reason || 'attempted a screenshot or switched screens',
    });
  });

  // ==================== 5. RANDOM MATCH ====================
  socket.on('find-random', ({ profile } = {}) => {
    leaveCurrentRoom(socket);
    if (profile) userProfile.set(socket.id, sanitizeProfile(profile));

    randomQueue = randomQueue.filter((id) => io.sockets.sockets.has(id) && id !== socket.id);

    if (randomQueue.length > 0) {
      const partnerId = randomQueue.shift();
      const partnerSocket = io.sockets.sockets.get(partnerId);
      if (partnerSocket) {
        const roomId = generateCode('RND-', 5);
        activeRooms.set(roomId, {
          type: 'random',
          title: 'Random Match',
          members: new Set([socket.id, partnerId]),
        });
        userRoom.set(socket.id, roomId);
        userRoom.set(partnerId, roomId);

        socket.join(roomId);
        partnerSocket.join(roomId);

        const me = userProfile.get(socket.id);
        const partner = userProfile.get(partnerId);

        socket.emit('random-matched', { roomId, type: 'random', title: 'Random Match', partner });
        partnerSocket.emit('random-matched', { roomId, type: 'random', title: 'Random Match', partner: me });
        broadcastStats();
        return;
      }
    }

    randomQueue.push(socket.id);
    socket.emit('waiting-random');
    broadcastStats();
  });

  socket.on('cancel-random', () => {
    removeFromQueue(socket.id);
    broadcastStats();
  });

  socket.on('leave-room', () => {
    leaveCurrentRoom(socket, true, false);
  });

  // ==================== 6. MESSAGING ====================
  socket.on('chat-message', async (payload) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId || !payload) return;
    const room = activeRooms.get(roomId);
    if (!room) return;

    const sender = userProfile.get(socket.id) || sanitizeProfile();
    const msg = {
      id: payload.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: payload.type || 'text',
      text: payload.type === 'text' ? String(payload.text || '').slice(0, 2500) : undefined,
      media: payload.media || undefined,
      duration: payload.duration || undefined,
      senderName: sender.name,
      senderAvatar: sender.avatar,
      timestamp: Date.now(),
    };

    if (room.type === 'permanent' && msg.type !== 'view-once') {
      try {
        await storage.savePermanentMessage(roomId, msg);
      } catch (err) {
        console.error('Vault save error:', err.message);
      }
    }

    socket.to(roomId).emit('chat-message', msg);
  });

  socket.on('view-once-opened', ({ msgId }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId || !msgId) return;
    socket.to(roomId).emit('view-once-opened', { msgId });
  });

  socket.on('typing', ({ isTyping }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    socket.to(roomId).emit('typing', { isTyping: Boolean(isTyping) });
  });

  // ==================== 7. WEBRTC AUDIO & VIDEO CALL SIGNALING ====================
  socket.on('call-request', ({ callType }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    const caller = userProfile.get(socket.id) || sanitizeProfile();
    socket.to(roomId).emit('call-incoming', {
      callType: callType === 'video' ? 'video' : 'audio',
      callerName: caller.name,
      callerAvatar: caller.avatar,
    });
  });

  socket.on('call-accept', ({ callType }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    socket.to(roomId).emit('call-accepted', { callType });
  });

  socket.on('call-reject', () => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    socket.to(roomId).emit('call-rejected');
  });

  socket.on('call-end', () => {
    const roomId = userRoom.get(socket.id);
    if (!roomId) return;
    socket.to(roomId).emit('call-ended');
  });

  socket.on('webrtc-offer', ({ offer }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId || !offer) return;
    socket.to(roomId).emit('webrtc-offer', { offer });
  });

  socket.on('webrtc-answer', ({ answer }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId || !answer) return;
    socket.to(roomId).emit('webrtc-answer', { answer });
  });

  socket.on('webrtc-ice-candidate', ({ candidate }) => {
    const roomId = userRoom.get(socket.id);
    if (!roomId || !candidate) return;
    socket.to(roomId).emit('webrtc-ice-candidate', { candidate });
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket, true, false);
    userProfile.delete(socket.id);
    broadcastStats();
  });
});

const PORT = process.env.PORT || 3000;
storage.initStorage().then(() => {
  server.listen(PORT, () => {
    console.log(`Whisper Atelier v3 running on port ${PORT}`);
  });
});
