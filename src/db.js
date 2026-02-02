const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const DB_PATH = path.join(__dirname, '..', 'data.sqlite');

let db;

/**
 * Initialize the SQLite database, create tables if needed,
 * and seed with a sample user for testing the flow.
 */
function initDb() {
  db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
      console.error('Failed to connect to SQLite database', err);
      return;
    }

    console.log('Connected to SQLite database at', DB_PATH);

    db.serialize(() => {
      db.run(
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          reset_token TEXT,
          reset_expires_at INTEGER
        )`,
        (err2) => {
          if (err2) {
            console.error('Error creating users table', err2);
          } else {
            console.log('Ensured users table exists.');
            seedDemoUser();
          }
        }
      );
    });
  });
}

/**
 * Seed a demo user if it does not exist.
 * Email: demo@example.com
 * Password: Password123! (stored as plain text here for simplicity;
 * in a real system, always hash passwords with bcrypt or similar.)
 */
function seedDemoUser() {
  const email = 'demo@example.com';
  const password = 'Password123!';

  db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
    if (err) {
      console.error('Error checking for demo user', err);
      return;
    }

    if (!row) {
      db.run(
        'INSERT INTO users (email, password) VALUES (?, ?)',
        [email, password],
        (err2) => {
          if (err2) {
            console.error('Error inserting demo user', err2);
          } else {
            console.log('Seeded demo user with email demo@example.com and password Password123!');
          }
        }
      );
    }
  });
}

function findUserByEmail(email) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
      if (err) {
        return reject(err);
      }
      resolve(row || null);
    });
  });
}

function findUserByResetToken(token) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE reset_token = ?', [token], (err, row) => {
      if (err) {
        return reject(err);
      }
      resolve(row || null);
    });
  });
}

function updateUserResetToken(userId, token, expiresAtMs) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE users SET reset_token = ?, reset_expires_at = ? WHERE id = ?',
      [token, expiresAtMs, userId],
      function (err) {
        if (err) {
          return reject(err);
        }
        resolve();
      }
    );
  });
}

function updateUserPassword(userId, newPassword) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE users SET password = ?, reset_token = NULL, reset_expires_at = NULL WHERE id = ?',
      [newPassword, userId],
      function (err) {
        if (err) {
          return reject(err);
        }
        resolve();
      }
    );
  });
}

module.exports = {
  initDb,
  findUserByEmail,
  findUserByResetToken,
  updateUserResetToken,
  updateUserPassword
};

