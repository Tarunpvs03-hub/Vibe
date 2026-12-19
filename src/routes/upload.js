import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authenticate } from '../middleware/authenticate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadRouter = Router();
uploadRouter.use(authenticate);

const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET &&
  !process.env.CLOUDINARY_CLOUD_NAME.startsWith('your_')
);

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

const uploadImage = async (file, folder, transformation) => {
  if (hasCloudinaryConfig) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder, transformation }, (error, res) => {
          if (error) reject(error);
          else resolve(res);
        })
        .end(file.buffer);
    });
    return result.secure_url;
  }

  // Local disk fallback when Cloudinary isn't configured (dev/demo)
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const ext = path.extname(file.originalname) || '.png';
  const filename = `${uuidv4()}${ext}`;
  await fs.promises.writeFile(path.join(uploadsDir, filename), file.buffer);
  return `/uploads/${filename}`;
};

// POST /api/upload/avatar - upload profile picture
uploadRouter.post('/avatar', upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const url = await uploadImage(req.file, 'vibe/avatars', [
      { width: 200, height: 200, crop: 'fill', gravity: 'face' },
    ]);

    res.json({ url });
  } catch (error) {
    next(error);
  }
});

// POST /api/upload/image - upload message image
uploadRouter.post('/image', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const url = await uploadImage(req.file, 'vibe/messages', [
      { quality: 'auto', fetch_format: 'auto' },
    ]);

    res.json({ url });
  } catch (error) {
    next(error);
  }
});
