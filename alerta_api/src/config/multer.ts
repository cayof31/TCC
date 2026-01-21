import multer from 'multer';

// Salva na memória RAM temporariamente
const storage = multer.memoryStorage();

export const upload = multer({ storage: storage });