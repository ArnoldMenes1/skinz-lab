import { put } from "@vercel/blob";
import formidable from "formidable";
import { readFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";

export const config = { api: { bodyParser: false, maxDuration: 30 } };
const MAX_FILE_SIZE = 4 * 1024 * 1024;
function isRateLimited(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const buckets = globalThis.__skinzUploadBuckets || (globalThis.__skinzUploadBuckets = new Map());
  let bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt < now) bucket = { count: 0, resetAt: now + 60 * 60 * 1000 };
  bucket.count += 1; buckets.set(ip, bucket);
  if (buckets.size > 1000) for (const [key, value] of buckets) if (value.resetAt < now) buckets.delete(key);
  return bucket.count > 24;
}
const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

function field(value) { return Array.isArray(value) ? value[0] : value; }
function respond(res, status, payload) { res.status(status).setHeader("Cache-Control", "no-store").json(payload); }

export default async function handler(req, res) {
  if (req.method !== "POST") return respond(res, 405, { error: "Méthode non autorisée." });
  if (isRateLimited(req)) return respond(res, 429, { error: "Trop d’images envoyées depuis cette connexion. Réessaie plus tard." });
  let parsedFiles = [];
  try {
    const form = formidable({ maxFileSize: MAX_FILE_SIZE, maxTotalFileSize: MAX_FILE_SIZE, maxFiles: 1, allowEmptyFiles: false, multiples: false, uploadDir: "/tmp" });
    const [fields, files] = await form.parse(req);
    const file = Array.isArray(files.file) ? files.file[0] : files.file;
    if (file) parsedFiles.push(file.filepath);
    const orderId = String(field(fields.orderId) || "");
    const category = String(field(fields.category) || "");
    if (!/^[0-9a-f-]{36}$/i.test(orderId)) return respond(res, 400, { error: "Référence de demande invalide." });
    if (!["design", "device"].includes(category)) return respond(res, 400, { error: "Catégorie de fichier invalide." });
    if (!file) return respond(res, 400, { error: "Aucun fichier reçu." });
    if (!allowed.has(file.mimetype)) return respond(res, 415, { error: "Format refusé. Utilise JPG, PNG ou WEBP." });
    if (file.size > MAX_FILE_SIZE) return respond(res, 413, { error: "Chaque image doit peser 4 Mo maximum." });

    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.mimetype];
    const bytes = await readFile(file.filepath);
    const pathname = `orders/${orderId}/${category}/${randomUUID()}.${extension}`;
    const blob = await put(pathname, new Blob([bytes], { type: file.mimetype }), {
      access: "private",
      addRandomSuffix: false,
      contentType: file.mimetype,
      allowOverwrite: false
    });
    return respond(res, 200, { pathname: blob.pathname, name: file.originalFilename || `image.${extension}`, size: file.size, contentType: file.mimetype, category });
  } catch (error) {
    const message = error?.code === "LIMIT_FILE_SIZE" ? "Image trop volumineuse (4 Mo maximum)." : "Impossible d'enregistrer ce fichier. Réessaie avec une image JPG, PNG ou WEBP.";
    return respond(res, 400, { error: message });
  } finally {
    await Promise.all(parsedFiles.map(path => unlink(path).catch(() => {})));
  }
}
