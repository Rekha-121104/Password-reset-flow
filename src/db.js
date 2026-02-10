const { MongoClient } = require('mongodb');

let client;
let db;

const DEFAULT_URI = 'mongodb://127.0.0.1:27017';
const DEFAULT_DB_NAME = 'password_reset_demo';

/**
 * Initialize MongoDB, ensure indexes, and seed a demo user.
 */
async function initDb() {
  try {
    const uri = process.env.MONGODB_URI || DEFAULT_URI;
    const dbName = process.env.MONGODB_DB || DEFAULT_DB_NAME;

    client = new MongoClient(uri);
    await client.connect();

    db = client.db(dbName);
    const users = db.collection('users');

    // Ensure email is unique
    await users.createIndex({ email: 1 }, { unique: true });

    // Seed demo user if missing
    const email = 'demo@example.com';
    const password = 'Password123!'; // for demo only; hash in real apps

    await users.updateOne(
      { email },
      {
        $setOnInsert: {
          email,
          password
        }
      },
      { upsert: true }
    );

    console.log('Connected to MongoDB and ensured demo user exists.');
  } catch (err) {
    console.error('Error initializing MongoDB', err);
  }
}

function getUsersCollection() {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return db.collection('users');
}

async function findUserByEmail(email) {
  const users = getUsersCollection();
  return users.findOne({ email });
}

async function findUserByResetToken(token) {
  const users = getUsersCollection();
  return users.findOne({ resetToken: token });
}

async function updateUserResetToken(userId, token, expiresAtMs) {
  const users = getUsersCollection();
  await users.updateOne(
    { _id: userId },
    {
      $set: {
        resetToken: token,
        resetExpiresAt: expiresAtMs
      }
    }
  );
}

async function updateUserPassword(userId, newPassword) {
  const users = getUsersCollection();
  await users.updateOne(
    { _id: userId },
    {
      $set: { password: newPassword },
      $unset: { resetToken: '', resetExpiresAt: '' }
    }
  );
}

module.exports = {
  initDb,
  findUserByEmail,
  findUserByResetToken,
  updateUserResetToken,
  updateUserPassword
};

