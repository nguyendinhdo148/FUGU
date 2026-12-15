import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { ROLES, permissionsFor } from "../config/permissions.js";

export { ROLES };

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Empty for accounts created with "Sign in with Google" until the guest sets a password.
    passwordHash: { type: String, select: false },
    googleId: { type: String, index: { unique: true, sparse: true } },
    avatar: { type: String, default: "" },
    avatarPublicId: { type: String, select: false }, // Cloudinary id of an uploaded avatar (Google photos have none)
    // Tokens issued before this moment are rejected (password changed / reset).
    passwordChangedAt: { type: Date },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    // Last "forgot password" email, so one inbox can't be flooded with reset mails.
    resetRequestedAt: { type: Date, select: false },
    // false = signed up with a password and hasn't clicked the email link yet (can't book until then).
    // Missing (older accounts, admin-created, Google) counts as verified.
    emailVerified: { type: Boolean },
    verifyTokenHash: { type: String, select: false },
    verifyTokenExpires: { type: Date, select: false },
    verifySentAt: { type: Date, select: false },
    phone: { type: String, trim: true, default: "" },
    role: { type: String, enum: ROLES, default: "user", index: true },
    active: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 12);
  // A second back so a token signed right after this (iat is in whole seconds) stays valid.
  this.passwordChangedAt = new Date(Date.now() - 1000);
  this.resetTokenHash = undefined;
  this.resetTokenExpires = undefined;
};

userSchema.methods.checkPassword = function checkPassword(password) {
  return this.passwordHash ? bcrypt.compare(password, this.passwordHash) : Promise.resolve(false);
};

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    delete ret.resetTokenHash;
    delete ret.resetTokenExpires;
    delete ret.resetRequestedAt;
    delete ret.verifyTokenHash;
    delete ret.verifyTokenExpires;
    delete ret.verifySentAt;
    delete ret.avatarPublicId;
    ret.emailVerified = ret.emailVerified !== false;
    delete ret.googleId;
    ret.permissions = permissionsFor(ret.role);
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
