import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

function validateEnvironment() {
  const { MONGODB_URI, JWT_SECRET } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is required');
  }

  if (!/^mongodb(\+srv)?:\/\//.test(MONGODB_URI)) {
    throw new Error('MONGODB_URI must be a MongoDB connection string');
  }

  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters');
  }
}

async function startServer() {
  try {
    validateEnvironment();
    await connectDB();

    const port = Number.parseInt(process.env.PORT || '5000', 10);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be a valid TCP port');
    }

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

startServer();
