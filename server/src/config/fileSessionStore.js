// DEVELOPMENT session store: keeps sessions in server/data/sessions.enc so
// a backend restart does NOT log you out of Google Drive.
// The file holds Google tokens, so it is encrypted (AES-256-GCM) with a key
// derived from SESSION_SECRET. Production will use MongoDB instead.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import session from 'express-session';

const FILE = path.resolve('data', 'sessions.enc');
const SAVE_DELAY_MS = 500;
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

export default class FileSessionStore extends session.Store {
  constructor(secret) {
    super();
    this.key = crypto.scryptSync(secret, 'company-ai-session-store', 32);
    this.sessions = this.#load(); // { sid: { data, expires } }
    this.timer = null;
  }

  #encrypt(text) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]);
  }

  #decrypt(buffer) {
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.key, buffer.subarray(0, 12));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString('utf8');
  }

  #load() {
    try {
      const all = JSON.parse(this.#decrypt(fs.readFileSync(FILE)));
      const now = Date.now();
      return Object.fromEntries(Object.entries(all).filter(([, s]) => s.expires > now));
    } catch (err) {
      // Missing file, or SESSION_SECRET changed: start fresh (users just reconnect).
      if (err.code !== 'ENOENT') console.warn('⚠️  Saved sessions could not be read; starting fresh.');
      return {};
    }
  }

  // Write at most twice a second, never in the middle of another write.
  #scheduleSave() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        fs.mkdirSync(path.dirname(FILE), { recursive: true });
        const tmp = `${FILE}.tmp`;
        fs.writeFileSync(tmp, this.#encrypt(JSON.stringify(this.sessions)));
        fs.renameSync(tmp, FILE);
      } catch (err) {
        console.error('❌ Could not save sessions:', err.message);
      }
    }, SAVE_DELAY_MS);
  }

  #expiry(sess) {
    const exp = sess?.cookie?.expires ? new Date(sess.cookie.expires).getTime() : NaN;
    return Number.isFinite(exp) ? exp : Date.now() + DEFAULT_TTL_MS;
  }

  get(sid, cb) {
    const s = this.sessions[sid];
    if (!s) return cb(null, null);
    if (s.expires <= Date.now()) {
      this.destroy(sid, () => {});
      return cb(null, null);
    }
    return cb(null, s.data);
  }

  set(sid, sess, cb) {
    this.sessions[sid] = { data: sess, expires: this.#expiry(sess) };
    this.#scheduleSave();
    cb?.(null);
  }

  touch(sid, sess, cb) {
    if (this.sessions[sid]) {
      this.sessions[sid].expires = this.#expiry(sess);
      this.#scheduleSave();
    }
    cb?.(null);
  }

  destroy(sid, cb) {
    delete this.sessions[sid];
    this.#scheduleSave();
    cb?.(null);
  }
}
