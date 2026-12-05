import dns from "node:dns";
import https from "node:https";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { NodeHttpHandler } from "@smithy/node-http-handler";

function lookupWithFallback(
  hostname: string,
  options: dns.LookupOneOptions | dns.LookupAllOptions,
  callback: (
    err: NodeJS.ErrnoException | null,
    address: string | dns.LookupAddress[],
    family?: number
  ) => void
) {
  dns.lookup(hostname, options as dns.LookupOneOptions, (err, address, family) => {
    if (!err) {
      if ((options as dns.LookupAllOptions)?.all) {
        callback(null, address as unknown as dns.LookupAddress[]);
      } else {
        callback(null, address as unknown as string, family);
      }
      return;
    }

    const resolver = new dns.Resolver();
    resolver.setServers(["8.8.8.8", "1.1.1.1"]);
    resolver.resolve4(hostname, (rErr, addrs) => {
      if (rErr || !addrs || addrs.length === 0) {
        callback(err, "");
        return;
      }
      if ((options as dns.LookupAllOptions)?.all) {
        callback(
          null,
          addrs.map((a) => ({ address: a, family: 4 }))
        );
      } else {
        callback(null, addrs[0], 4);
      }
    });
  });
}

declare global {
  var __kuwoliS3: S3Client | undefined;
}

export const UPLOADS_BUCKET = "uploads";

export function getS3Client(): S3Client {
  if (!globalThis.__kuwoliS3) {
    const agent = new https.Agent({
      lookup: lookupWithFallback as unknown as typeof dns.lookup,
      keepAlive: true,
    });

    globalThis.__kuwoliS3 = new S3Client({
      region: process.env.AWS_REGION || "us-east-2",
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      requestHandler: new NodeHttpHandler({ httpsAgent: agent }),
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
}

export async function downloadObject(key: string) {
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
  return {
    bytes,
    contentType: res.ContentType || "application/octet-stream",
  };
}
