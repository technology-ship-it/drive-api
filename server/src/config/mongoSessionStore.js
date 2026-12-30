// PRODUCTION session store: keeps sessions in MongoDB (collection "sessions"),
// so redeploys/restarts on a host like Render do NOT log users out.
// Session data holds Google tokens, so it is encrypted (AES-256-GCM) with a
// key derived from SESSION_SECRET before it is written to the database.
// MongoDB deletes expired sessions by itself (TTL index on "expires").
import crypto from 'crypto';
import mongoose from 'mongoose';
import session from 'express-session';

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

const sessionSchema = new mongoose.Schema(
  {
    _id: String,                                   // the session id
    data: String,                                  // encrypted session (base64)
    expires: { type: Date, index: { expires: 0 } }, // TTL: removed when this date passes
  },
  { versionKey: false, collection: 'sessions' },
);

const SessionModel = mongoose.models.Session || mongoose.model('Session', sessionSchema);

export default class MongoSessionStore extends session.Store {
  constructor(secret) {
    super();
    this.key = crypto.scryptSync(secret, 'company-ai-session-store', 32);
  }

  #encrypt(text) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
  }

  #decrypt(text) {
    const buffer = Buffer.from(text, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.key, buffer.subarray(0, 12));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString('utf8');
  }

  #expiry(sess) {
    const exp = sess?.cookie?.expires ? new Date(sess.cookie.expires) : null;
    return exp && Number.isFinite(exp.getTime()) ? exp : new Date(Date.now() + DEFAULT_TTL_MS);
  }

  get(sid, cb) {
    SessionModel.findById(sid).lean()
      .then((doc) => {
        if (!doc || doc.expires <= new Date()) return cb(null, null);
        try {
          return cb(null, JSON.parse(this.#decrypt(doc.data)));
        } catch {
          return cb(null, null); // SESSION_SECRET changed: treat as logged out
        }
      })
      .catch((err) => cb(err));
  }

  set(sid, sess, cb) {
    SessionModel.updateOne(
      { _id: sid },
      { data: this.#encrypt(JSON.stringify(sess)), expires: this.#expiry(sess) },
      { upsert: true },
    )
      .then(() => cb?.(null))
      .catch((err) => cb?.(err));
  }

  touch(sid, sess, cb) {
    SessionModel.updateOne({ _id: sid }, { expires: this.#expiry(sess) })
      .then(() => cb?.(null))
      .catch((err) => cb?.(err));
  }

  destroy(sid, cb) {
    SessionModel.deleteOne({ _id: sid })
      .then(() => cb?.(null))
      .catch((err) => cb?.(err));
  }
}
