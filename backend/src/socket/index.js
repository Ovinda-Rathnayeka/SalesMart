function registerSocketHandlers(io) {
  io.on('connection', socket => {
    socket.on('join_auction', auctionId => {
      socket.join(`auction:${auctionId}`);
    });

    socket.on('leave_auction', auctionId => {
      socket.leave(`auction:${auctionId}`);
    });

    socket.on('join_chat', conversationId => {
      socket.join(`chat:${conversationId}`);
    });

    socket.on('leave_chat', conversationId => {
      socket.leave(`chat:${conversationId}`);
    });
  });
}

module.exports = registerSocketHandlers;

