import { v2 as cloudinary } from 'cloudinary';

// 1. Configuração (igual antes)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, // Ou coloque a string direto aqui para testar
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
} as any);

// 2. Função manual de Upload
export const uploadToCloudinary = async (file: Express.Multer.File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'ufmt_reports', 
        resource_type: 'auto',  
      },
      (error, result) => {
        if (error) return reject(error);
        if (result) return resolve(result.secure_url); 
        reject(new Error("Erro desconhecido no upload do Cloudinary"));
      }
    );

    uploadStream.end(file.buffer);
  });
};