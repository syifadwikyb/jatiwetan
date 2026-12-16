import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { cekApiKey } from './middleware/auth.js';
import notaRouter from './routes/nota.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const app = express();

const allowedOrigin = process.env.FRONTEND_URL;
app.use(
  cors({
    origin: allowedOrigin ? allowedOrigin.split(',').map((s) => s.trim()) : true,
  }),
);

// Rate limit sederhana: maksimal 30 permintaan per menit per IP
const rateMap = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const entry = rateMap.get(ip);

  if (!entry || now - entry.start > windowMs) {
    rateMap.set(ip, { start: now, count: 1 });
    return next();
  }
  if (entry.count >= 30) {
    return res
      .status(429)
      .json({ ok: false, message: 'Terlalu banyak permintaan. Coba lagi sebentar.' });
  }
  entry.count += 1;
  return next();
}

app.use('/api/nota', rateLimit, cekApiKey, notaRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server Nota berjalan di http://localhost:${PORT}`);
});
