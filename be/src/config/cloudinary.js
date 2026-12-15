import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

const { cloudName, apiKey, apiSecret } = env.cloudinary;
export const isCloudinaryConfigured = Boolean(cloudName && apiKey && apiSecret);

if (isCloudinaryConfigured) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
} else {
  console.warn("Cloudinary is not configured – image uploads will be rejected.");
}

/**
 * Upload an in-memory file buffer to Cloudinary.
 * With `publicId` the existing asset is overwritten in place (same id, new version, CDN cache purged),
 * so replacing an image never leaves an orphan behind.
 */
export const uploadBuffer = (buffer, { folder, publicId, resourceType = "image" } = {}) =>
  new Promise((resolve, reject) => {
    const target = publicId
      ? { public_id: publicId, overwrite: true, invalidate: true }
      : { folder: folder ? `${env.cloudinary.folder}/${folder}` : env.cloudinary.folder };
    const stream = cloudinary.uploader.upload_stream(
      { ...target, resource_type: resourceType },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

export const destroyImage = async (publicId, resourceType = "image") => {
  if (!publicId || !isCloudinaryConfigured) return;
  await cloudinary.uploader.destroy(publicId, { invalidate: true, resource_type: resourceType });
};
