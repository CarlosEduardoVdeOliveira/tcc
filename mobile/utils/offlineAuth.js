import bcrypt from "bcryptjs";

// SecureStore keys accept only alphanumeric characters, dots, hyphens and underscores.
export const pendingRegistrationPasswordKey = (operationId) =>
  `pending_registration_password_${operationId}`;

export function shouldRestoreSignedInSession(token, userData, loggedOutFlag) {
  return Boolean(token && userData && loggedOutFlag !== "true");
}

export function bcryptSaltFromBytes(randomBytes, rounds = 10) {
  if (!randomBytes || randomBytes.length !== 16) {
    throw new Error("A senha offline requer 16 bytes aleatórios seguros.");
  }
  return `$2b$${String(rounds).padStart(2, "0")}$${bcrypt.encodeBase64(randomBytes, 16)}`;
}

export async function hashOfflinePasswordWith(password, getRandomBytesAsync) {
  if (typeof password !== "string" || typeof getRandomBytesAsync !== "function") {
    throw new Error("Não foi possível preparar a senha para uso offline.");
  }
  const randomBytes = await getRandomBytesAsync(16);
  return bcrypt.hash(password, bcryptSaltFromBytes(randomBytes));
}

export async function hashOfflinePassword(password) {
  // Keep this as a static Metro dependency (inside the function) so Hermes
  // does not try to load a split bundle chunk at runtime. Deferring require
  // still lets Node unit tests exercise the pure helpers without Expo.
  const Crypto = require("expo-crypto");
  return hashOfflinePasswordWith(password, Crypto.getRandomBytesAsync);
}

export function buildOfflineRegistration(formData, localId) {
  const { password, ...profile } = formData;
  const email = formData.email.trim().toLowerCase();

  return {
    email,
    password,
    user: {
      ...profile,
      id: localId,
      email,
      offlineEmail: email,
      offlinePendingRegistration: true,
    },
    operationData: { ...profile, email },
  };
}

export function canFallbackToOffline(error, cachedUser) {
  if (!error?.response) return true;

  const status = error.response.status;
  if (status >= 500) return true;

  // Offline-created accounts are not on the server until their queued
  // registration synchronizes. Other 401 responses mean invalid credentials.
  return status === 401 && cachedUser?.offlinePendingRegistration === true;
}

export async function verifyOfflineCredentials({ user, passwordVerifier, email, password }) {
  if (!user || !passwordVerifier || !email || !password) return false;

  const cachedEmail = user.offlineEmail || user.email;
  if (typeof cachedEmail !== "string" || cachedEmail.trim().toLowerCase() !== email.trim().toLowerCase()) {
    return false;
  }

  try {
    return await bcrypt.compare(password, passwordVerifier);
  } catch {
    return false;
  }
}
