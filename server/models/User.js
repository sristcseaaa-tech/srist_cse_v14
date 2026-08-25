import mongoose from "mongoose";
import { authConnection } from "../db.js";
import isAdminEmail from "../utils/isAdminEmail.js";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    lastLogin: { type: Date, default: null },
    lastLogout: { type: Date, default: null },

    // Profile photo — stored as a base64 data URL (e.g. "data:image/png;base64,...").
    // Simple approach that needs no file storage/CDN; fine for small avatar images.
    profileImage: { type: String, default: null },

    // Role-based access:
    //  "user"      — normal account, no editing rights beyond their own profile.
    //  "editor"    — can manage ONE department's public page (faculty, notices,
    //                events) — see editorDept below. Assigned by an admin.
    //  "exam_role" — can view AND work (add/remove) the Exam Cell notices
    //                for every year (1st/2nd/3rd) at /exam-cells/*. Does not
    //                grant department-editor or admin rights. Assigned by an
    //                admin from Admin → Employees & accounts, same as editor.
    //  "admin"     — full control: sees every employee/user, can delete
    //                accounts, and can promote/demote anyone to editor,
    //                exam_role, or back to a normal user. Admins can also
    //                edit any department page and the Exam Cell pages.
    // The very first person to ever sign up on the site is made admin
    // automatically (see /signup) so there's always at least one.
    role: { type: String, enum: ["user", "editor", "admin", "exam_role"], default: "user" },

    // Which department (course slug — "cse", "me", "etce", "ee", "ce") this
    // account may edit, when role === "editor". Null for "user"/"admin".
    editorDept: { type: String, default: null },

    // Which department this employee profile belongs to (course slug —
    // "cse", "me", "etce", "ee", "ce"). Set by an admin when the profile is
    // created, independent of editorDept (a non-editor "user" can still
    // belong to a department; an editor's department usually matches the
    // one they're scoped to edit, but doesn't have to).
    department: { type: String, default: null },

    // Email verification — a user cannot log in until emailVerified is true.
    // Verification is done with a 6-digit OTP emailed at signup / when an
    // admin creates the account (not a click-through link).
    emailVerified: { type: Boolean, default: false },
    emailVerifyOtpCode: { type: String, default: null },
    emailVerifyOtpExpires: { type: Date, default: null },

    // Login OTP — after a correct password, a 6-digit code is emailed and
    // must be entered before a session token is issued.
    loginOtpCode: { type: String, default: null },
    loginOtpExpires: { type: Date, default: null },

    // Change-password OTP — after the current password is verified, a
    // 6-digit code is emailed; the new password is only applied once that
    // code is confirmed.
    passwordOtpCode: { type: String, default: null },
    passwordOtpExpires: { type: Date, default: null },

    // Birthday — a second authentication factor for changing the password
    // (on top of the current password), stored as "YYYY-MM-DD". Not set at
    // signup; the account is prompted to fill it in right after logging in
    // if it's still missing (see BirthdayPrompt.jsx on the client). Once
    // set it's locked (see PUT /profile/birthday) since it's now acting as
    // a security credential, not just a profile field.
    birthday: { type: String, default: null }
  },
  { timestamps: true } // adds createdAt / updatedAt
);

// Never send the password hash back in API responses.
UserSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    createdAt: this.createdAt,
    lastLogin: this.lastLogin,
    role: this.role,
    editorDept: this.editorDept || null,
    department: this.department || null,
    // Kept for backward compatibility with existing frontend checks
    // (user.isAdmin) — true for role "admin" OR a legacy hardcoded email.
    isAdmin: this.role === "admin" || isAdminEmail(this.email),
    emailVerified: this.emailVerified,
    profileImage: this.profileImage || null,
    birthday: this.birthday || null
  };
};

export default authConnection.model("User", UserSchema);
