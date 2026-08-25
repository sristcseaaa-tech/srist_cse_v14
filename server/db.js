import mongoose from "mongoose";

// Two separate databases, two separate connections:
//   contentConnection -> everything the site DISPLAYS (Content, Stat, Course, Recruiter, Message)
//   authConnection     -> everything about ACCOUNTS (User / sign up, sign in, sign out)
// Keeping them separate means the customize/homepage data and the user-accounts
// data live in physically different MongoDB clusters, per project requirements.

export const contentConnection = mongoose.createConnection();
export const authConnection = mongoose.createConnection();

export async function connectDatabases() {
  const contentUri = process.env.MONGODB_URI;
  const authUri = process.env.AUTH_MONGODB_URI;

  if (!contentUri) throw new Error("MONGODB_URI is not set in server/.env");
  if (!authUri) throw new Error("AUTH_MONGODB_URI is not set in server/.env");

  // Connect one at a time (not Promise.all) so a failure clearly names
  // which database it came from, instead of one generic error for both.
  try {
    await contentConnection.openUri(contentUri);
    console.log("Content DB connected");
  } catch (err) {
    throw new Error(`CONTENT DB (MONGODB_URI) failed to connect — ${err.message}`);
  }

  try {
    await authConnection.openUri(authUri);
    console.log("Auth DB connected");
  } catch (err) {
    throw new Error(`AUTH DB (AUTH_MONGODB_URI) failed to connect — ${err.message}`);
  }
}
