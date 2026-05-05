const jwt = require('jsonwebtoken');
const User = require('../models/User');

const setupSocket = (io) => {
  // Authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'agrilink_secret_key');
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    console.log(`🔌 ${user.name} (${user.role}) connected — Socket: ${socket.id}`);

    // Join personal room for direct notifications
    socket.join(`user_${user._id}`);

    // Admins join admin room for dispute alerts
    if (user.role === 'admin') {
      socket.join('admin_room');
      console.log(`👑 Admin ${user.name} joined admin_room`);
    }

    // ─── GPS TRACKING ─────────────────────────────────────────
    // Farmer/landowner sends GPS update
    socket.on('gps_update', (data) => {
      const { landId, latitude, longitude, accuracy } = data;
      console.log(`📍 GPS from ${user.name}: [${latitude}, ${longitude}]`);

      // Broadcast to admin room and land-watchers
      io.to('admin_room').emit('gps_received', {
        userId: user._id,
        userName: user.name,
        userRole: user.role,
        landId,
        latitude,
        longitude,
        accuracy,
        timestamp: new Date()
      });

      // Confirm back to sender
      socket.emit('gps_confirmed', { latitude, longitude, timestamp: new Date() });
    });

    // ─── NOTIFICATIONS ─────────────────────────────────────────
    // Mark notification as read
    socket.on('mark_read', ({ notificationId }) => {
      socket.emit('notification_read', { notificationId });
    });

    // ─── MESSAGING ─────────────────────────────────────────────
    // Simple in-app messaging between farmer and landowner about a contract
    socket.on('send_message', (data) => {
      const { recipientId, contractId, message } = data;
      const msgPayload = {
        from: { id: user._id, name: user.name, role: user.role },
        contractId,
        message,
        timestamp: new Date()
      };
      // Send to recipient
      io.to(`user_${recipientId}`).emit('new_message', msgPayload);
      // Echo back to sender
      socket.emit('message_sent', msgPayload);
    });

    // ─── LAND MONITORING ───────────────────────────────────────
    // Watch a specific land for status changes
    socket.on('watch_land', ({ landId }) => {
      socket.join(`land_${landId}`);
      socket.emit('watching_land', { landId });
    });

    socket.on('unwatch_land', ({ landId }) => {
      socket.leave(`land_${landId}`);
    });

    // ─── CONTRACT REAL-TIME ────────────────────────────────────
    socket.on('join_contract', ({ contractId }) => {
      socket.join(`contract_${contractId}`);
    });

    // ─── ONLINE STATUS ─────────────────────────────────────────
    io.to('admin_room').emit('user_online', {
      userId: user._id,
      name: user.name,
      role: user.role,
      timestamp: new Date()
    });

    socket.on('disconnect', () => {
      console.log(`🔌 ${user.name} disconnected`);
      io.to('admin_room').emit('user_offline', {
        userId: user._id,
        name: user.name,
        timestamp: new Date()
      });
    });
  });

  // ─── HELPER: Emit land status change ─────────────────────────
  io.notifyLandUpdate = (landId, data) => {
    io.to(`land_${landId}`).emit('land_updated', { landId, ...data });
  };

  console.log('✅ Socket.IO configured with GPS tracking & real-time events');
  return io;
};

module.exports = setupSocket;
