const crypto = require('crypto');
const mongoose = require('mongoose');

const users = [];
const notes = [];

function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

function createId() {
  return crypto.randomUUID();
}

module.exports = {
  createId,
  isMongoConnected,
  notes,
  users
};
