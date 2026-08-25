import React, { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../authApi.js";

const AuthContext = createContext(null);
const TOKEN_KEY = "srist_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On load (or whenever the token changes), fetch the current user profile.
  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    authApi
      .me(token)
      .then(({ user }) => setUser(user))
      .catch(() => {
        // token invalid/expired
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function signup(payload) {
    // No token comes back anymore — the account is created unverified and
    // a verification email is sent. The caller (SignIn page) shows a
    // "check your email" message instead of navigating in as logged-in.
    return authApi.signup(payload);
  }

  async function resendVerification(email) {
    return authApi.resendVerification(email);
  }

  // Confirm the 6-digit code emailed at signup / admin account creation.
  async function verifyEmailOtp({ email, otp }) {
    return authApi.verifyEmailOtp({ email, otp });
  }

  // Admin-only: create a brand-new employee profile directly (name, email,
  // password, role, department). Doesn't touch the current session at all.
  async function adminCreateUser(payload) {
    return authApi.adminCreateUser(payload, token);
  }

  // Login with password — a correct password logs the user straight in.
  async function login(payload) {
    const { token: newToken, user: newUser } = await authApi.login(payload);
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
  }

  // Login with OTP, step 1 — no password. Sends a 6-digit code to the given
  // email. The caller (SignIn page) then shows the OTP step and calls
  // verifyLoginOtp() below to actually complete the login.
  async function requestLoginOtp(email) {
    return authApi.requestLoginOtp(email);
  }

  // Login with OTP, step 2 — submits the code and completes the login.
  async function verifyLoginOtp({ email, otp }) {
    const { token: newToken, user: newUser } = await authApi.verifyLoginOtp({ email, otp });
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
  }

  async function resendLoginOtp(email) {
    return authApi.resendLoginOtp(email);
  }

  async function logout() {
    try {
      if (token) await authApi.logout(token);
    } catch {
      // even if the server call fails, still clear the local session
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }

  // Called after a successful profile save so the navbar greeting, admin
  // check, etc. reflect the new name/email immediately without a reload.
  function updateUser(newUser) {
    setUser(newUser);
  }

  async function uploadProfilePhoto(imageDataUrl) {
    const { user: updated } = await authApi.uploadProfilePhoto(imageDataUrl, token);
    setUser(updated);
    return updated;
  }

  async function removeProfilePhoto() {
    const { user: updated } = await authApi.removeProfilePhoto(token);
    setUser(updated);
    return updated;
  }

  // One-time: fills in the birthday used as a second factor when changing
  // the password. Called from the post-login BirthdayPrompt (or Profile).
  async function setBirthday(birthday) {
    const { user: updated } = await authApi.setBirthday(birthday, token);
    setUser(updated);
    return updated;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        signup,
        adminCreateUser,
        login,
        requestLoginOtp,
        verifyLoginOtp,
        resendLoginOtp,
        logout,
        updateUser,
        uploadProfilePhoto,
        removeProfilePhoto,
        setBirthday,
        resendVerification,
        verifyEmailOtp,
        isLoggedIn: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
