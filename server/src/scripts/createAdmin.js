import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import connectDB from '../config/db.js';
import User from '../models/User.js';

export async function createAdmin(env = process.env) {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_DEPARTMENT } = env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_DEPARTMENT) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_DEPARTMENT are required'
    );
  }
  if (ADMIN_PASSWORD.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existingAdmin = await User.findOne({ email, role: 'admin' });
  if (existingAdmin) {
    throw new Error('An admin account with this email already exists');
  }

  try {
    return await User.create({
      name: ADMIN_NAME.trim(),
      email,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: 'admin',
      department: ADMIN_DEPARTMENT.trim(),
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new Error('An account with this email already exists');
    }
    throw error;
  }
}

async function run() {
  try {
    await connectDB();
    await createAdmin();
    console.log('Admin account created successfully');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = await import('mongoose');
    await mongoose.default.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run();
}
