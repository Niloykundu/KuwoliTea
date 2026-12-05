import dns from "node:dns";
import https from "node:https";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { NodeHttpHandler } from "@smithy/node-http-handler";

interface CachedObject {
  bytes: Uint8Array;
  contentType: string;
  etag: string;
  cachedAt: number;
}

interface CachedDnsEntry {
  address: string;
  expiresAt: number;
}

declare global {
  var __kuwoliS3: S3Client | undefined;
  var __kuwoliObjectCache: Map<string, CachedObject> | undefined;
  var __kuwoliDnsCache: Map<string, CachedDnsEntry> | undefined;
}

const DNS_TTL_MS = 5 * 60 * 1000;
const MAX_OBJECT_CACHE_ENTRIES = 60;
const DISK_CACHE_DIR =
  process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME
    ? "/tmp/.kuwoli-cache/uploads"
    : path.join(process.cwd(), ".kuwoli-cache", "uploads");

function diskCachePaths(key: string) {
  const hash = crypto.createHash("sha1").update(key).digest("hex");
  return {
    bin: path.join(DISK_CACHE_DIR, `${hash}.bin`),
    meta: path.join(DISK_CACHE_DIR, `${hash}.json`),
  };
}

async function readDiskCache(key: string): Promise<CachedObject | null> {
  try {
    const { bin, meta } = diskCachePaths(key);
    const [bytes, metaRaw] = await Promise.all([
      fs.readFile(bin),
      fs.readFile(meta, "utf8"),
    ]);
    const parsed = JSON.parse(metaRaw) as { contentType: string; etag: string };
    return {
      bytes: new Uint8Array(bytes),
      contentType: parsed.contentType,
      etag: parsed.etag,
      cachedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

async function writeDiskCache(key: string, obj: CachedObject) {
  try {
    await fs.mkdir(DISK_CACHE_DIR, { recursive: true });
    const { bin, meta } = diskCachePaths(key);
    await Promise.all([
      fs.writeFile(bin, obj.bytes),
      fs.writeFile(
        meta,
        JSON.stringify({ contentType: obj.contentType, etag: obj.etag })
      ),
    ]);
  } catch {
    // ignore disk cache write errors
  }
}

function getDnsCache() {
  if (!globalThis.__kuwoliDnsCache) {
    globalThis.__kuwoliDnsCache = new Map();
  }
  return globalThis.__kuwoliDnsCache;
}

function getObjectCache() {
  if (!globalThis.__kuwoliObjectCache) {
    globalThis.__kuwoliObjectCache = new Map();
  }
  return globalThis.__kuwoliObjectCache;
}

export async function resolveHostFast(hostname: string): Promise<string> {
  const cache = getDnsCache();
  const cached = cache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.address;
  }

  const osLookup = new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("OS DNS timeout")), 400);
    dns.lookup(hostname, { family: 4 }, (err, address) => {
      clearTimeout(timer);
      if (err || !address) reject(err || new Error("No address"));
      else resolve(address);
    });
  });

  const publicLookup = new Promise<string>((resolve, reject) => {
    const resolver = new dns.Resolver();
    resolver.setServers(["8.8.8.8", "1.1.1.1"]);
    resolver.resolve4(hostname, (err, addrs) => {
      if (err || !addrs || addrs.length === 0) {
        reject(err || new Error("Public DNS failed"));
      } else {
        resolve(addrs[0]);
      }
    });
  });

  const address = await Promise.any([osLookup, publicLookup]);
  cache.set(hostname, { address, expiresAt: Date.now() + DNS_TTL_MS });
  return address;
}

function lookupWithFallback(
  hostname: string,
  options: dns.LookupOneOptions | dns.LookupAllOptions,
  callback: (
    err: NodeJS.ErrnoException | null,
    address: string | dns.LookupAddress[],
    family?: number
  ) => void
) {
  resolveHostFast(hostname)
    .then((address) => {
      if ((options as dns.LookupAllOptions)?.all) {
        callback(null, [{ address, family: 4 }]);
      } else {
        callback(null, address, 4);
      }
    })
    .catch((err) => {
      callback(err as NodeJS.ErrnoException, "");
    });
}

export const UPLOADS_BUCKET = "uploads";

export function getS3Client(): S3Client {
  if (!globalThis.__kuwoliS3) {
    const agent = new https.Agent({
      lookup: lookupWithFallback as unknown as typeof dns.lookup,
      keepAlive: true,
      maxSockets: 25,
      // Node 20+ autoSelectFamily conflicts with custom single-IPv4 lookup
      autoSelectFamily: false,
    } as https.AgentOptions);

    globalThis.__kuwoliS3 = new S3Client({
      region: process.env.AWS_REGION || "us-east-2",
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      requestHandler: new NodeHttpHandler({
        httpsAgent: agent,
        connectionTimeout: 15000,
        requestTimeout: 120000,
      }),
    });
  }
  return globalThis.__kuwoliS3;
}

export async function uploadObject(
  key: string,
  body: Buffer,
  contentType: string
) {
  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  const bytes = new Uint8Array(body);
  const etag = `"${crypto.createHash("sha1").update(bytes).digest("hex")}"`;
  const entry: CachedObject = { bytes, contentType, etag, cachedAt: Date.now() };
  getObjectCache().set(key, entry);
  await writeDiskCache(key, entry);
}

export async function downloadObject(key: string) {
  const cache = getObjectCache();
  const cached = cache.get(key);
  if (cached) {
    return {
      bytes: cached.bytes,
      contentType: cached.contentType,
      etag: cached.etag,
    };
  }

  const diskCached = await readDiskCache(key);
  if (diskCached) {
    cache.set(key, diskCached);
    return {
      bytes: diskCached.bytes,
      contentType: diskCached.contentType,
      etag: diskCached.etag,
    };
  }

  const s3 = getS3Client();
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    })
  );
  if (!res.Body) {
    throw new Error("Empty object body");
  }
  const bytes = await res.Body.transformToByteArray();
  const contentType = res.ContentType || "application/octet-stream";
  const etag = `"${crypto.createHash("sha1").update(bytes).digest("hex")}"`;
  const entry: CachedObject = { bytes, contentType, etag, cachedAt: Date.now() };

  if (cache.size >= MAX_OBJECT_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, entry);
  void writeDiskCache(key, entry);

  return { bytes, contentType, etag };
}
