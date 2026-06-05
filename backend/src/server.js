const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');

dotenv.config();

// Imports
const { connectMongoDB, prisma } = require('./config/db');
const redisClient = require('./config/redis');
const { typeDefs, resolvers } = require('./graphql/schema');
const { authenticateJWT } = require('./middleware/auth');
const { ipRateLimiter, userRateLimiter } = require('./middleware/rateLimiter');

// Routers
const authRouter = require('./routes/auth');
const employeeRouter = require('./routes/employee');
const leaveRouter = require('./routes/leave');
const payrollRouter = require('./routes/payroll');
const aiRouter = require('./routes/ai');
const recruitmentRouter = require('./routes/recruitment');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Initialize Databases
connectMongoDB();

// Initialize Socket.io with Redis Adapter for scaling
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

try {
  const pubClient = redisClient.duplicate();
  const subClient = redisClient.duplicate();
  Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
    io.adapter(createAdapter(pubClient, subClient));
    console.log('Socket.io Redis adapter connected successfully.');
  });
} catch (error) {
  console.warn('Could not initialize Redis Adapter for Socket.io. Falling back to memory adapter.', error.message);
}

// Socket Namespaces and Rooms
const notificationsNamespace = io.of('/notifications');
notificationsNamespace.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id} on /notifications`);

  socket.on('join', (data) => {
    const { userId, department } = data;
    if (userId) socket.join(`user:${userId}`);
    if (department) socket.join(`dept:${department}`);
    console.log(`Socket ${socket.id} joined rooms: user:${userId}, dept:${department}`);
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

const attendanceNamespace = io.of('/attendance');
const chatNamespace = io.of('/chat');

// Express Global Middlewares
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false // Disable CSP check locally for GraphQL sandbox
}));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply rate limits
app.use('/auth/', ipRateLimiter);
app.use('/api/', userRateLimiter); // Apply user limits to core data endpoints

// REST API Routes
app.use('/auth', authRouter);
app.use('/api/employee', employeeRouter);
app.use('/api/leave', leaveRouter);
app.use('/api/payroll', payrollRouter);
app.use('/api/ai', aiRouter);
app.use('/api/recruitment', recruitmentRouter);

// Health Check API
app.get('/health', async (req, res) => {
  try {
    // Assert DB Connections
    await prisma.$queryRaw`SELECT 1`;
    const mongoStatus = require('mongoose').connection.readyState === 1 ? 'healthy' : 'unhealthy';
    const redisStatus = redisClient.isReady ? 'healthy' : 'unhealthy';

    return res.status(200).json({
      status: 'healthy',
      postgres: 'healthy',
      mongodb: mongoStatus,
      redis: redisStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Apollo Server GraphQL Integration
const startGraphQLServer = async () => {
  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
  });

  await apolloServer.start();

  app.use(
    '/graphql',
    cors(),
    express.json(),
    expressMiddleware(apolloServer, {
      context: async ({ req }) => {
        // Expose user credentials inside GraphQL resolvers
        return { req };
      },
    })
  );
  console.log('GraphQL server initialized at /graphql');
};

startGraphQLServer();

// Global Express Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack);
  return res.status(500).json({
    message: 'An unexpected internal error occurred on the server.',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Start listening
server.listen(PORT, () => {
  console.log(`Server listening in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Export elements for unit and integration testing
module.exports = { app, server, io };
