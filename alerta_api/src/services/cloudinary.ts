import { v2 as cloudinary } from 'cloudinary';
import { logger } from '../utils/logger';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
} as any);

interface CloudinaryResponse {
  url: string;
  publicId: string;
}

export const uploadToCloudinary = async (file: Express.Multer.File): Promise<CloudinaryResponse> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'ufmt_reports', 
        resource_type: 'auto',  
      },
      (error, result) => {
        if (error) return reject(error);
        if (result) return resolve({ url: result.secure_url, publicId: result.public_id });
        reject(new Error("Erro desconhecido no upload do Cloudinary"));
      }
    );

    uploadStream.end(file.buffer);
  });
};

export const deleteFromCloudinary = async (publicId: string): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId);
    logger.info("Imagem removida (rollback)", {
      event: "cloudinary.rollback",
      publicId,
    });
  } catch (error) {
    logger.error("Falha ao remover imagem no rollback", error, { publicId });
  }
};

