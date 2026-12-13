import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const readAdminInput = async () => {
  let name = process.env.ADMIN_NAME?.trim();
  let email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD;

  if (name && email && password) {
    return { name, email, password };
  }

  if (!input.isTTY) {
    throw new Error(
      "Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD environment variables in non-interactive mode"
    );
  }

  const rl = readline.createInterface({ input, output });
  try {
    if (!name) {
      name = (await rl.question("Admin name: ")).trim();
    }
    if (!email) {
      email = (await rl.question("Admin email: ")).trim().toLowerCase();
    }
    if (!password) {
      password = await rl.question("Admin password (min 8 chars, letter + number): ");
    }
  } finally {
    rl.close();
  }

  return { name, email, password };
};

const createAdmin = async () => {
  try {
    const { name, email, password } = await readAdminInput();

    if (!name || name.length < 2) {
      throw new Error("Admin name must be at least 2 characters");
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new Error("Please provide a valid admin email address");
    }
    if (!password || !PASSWORD_REGEX.test(password)) {
      throw new Error(
        "Admin password must be 8-128 characters and contain at least one letter and one number"
      );
    }

    await connectDB();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log(`Administrator account already exists for ${email}`);
        return;
      }
      throw new Error(`A non-admin user already exists with email ${email}`);
    }

    await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true,
    });

    console.log(`Administrator account created successfully for ${email}`);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

createAdmin().catch((err) => {
  console.error(`Admin initialization failed: ${err.message}`);
  process.exit(1);
});
