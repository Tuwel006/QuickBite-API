import { Injectable } from '@nestjs/common';

/**
 * Stub uploads service. In production this would stream to S3 / Cloudinary.
 * Currently we only store remote placeholder image URLs.
 */
@Injectable()
export class UploadsService {
  async uploadImage(_file: any): Promise<{ url: string }> {
    const url = `https://picsum.photos/seed/${Date.now()}/600/400`;
    return { url };
  }
}
