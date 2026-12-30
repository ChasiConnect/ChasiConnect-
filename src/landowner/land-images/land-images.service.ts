import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';
import { Repository } from 'typeorm';
import { LandImage } from './entities/land-image.entity.js';
import { CreateLandImageDto } from './dto/create-land-image.dto.js';
import { UpdateLandImageDto } from './dto/update-land-image.dto.js';
import { LandsService } from '../lands/lands.service.js';
import { LandownerProfilesService } from '../landowner-profiles/landowner-profiles.service.js';

type UploadedImage = { mimetype: string; buffer: Buffer; originalname: string; size: number };
const MAX_IMAGES_PER_LAND = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable()
export class LandImagesService {
  private readonly uploadDirectory = resolve(process.cwd(), process.env.IMAGE_UPLOAD_DIR || './images');
  private readonly publicBaseUrl = (process.env.IMAGE_PUBLIC_BASE_URL || 'http://localhost:3000/uploads').replace(/\/+$/, '');

  constructor(
    @InjectRepository(LandImage) private readonly landImageRepository: Repository<LandImage>,
    private readonly landsService: LandsService,
    private readonly landownerProfilesService: LandownerProfilesService,
  ) {}

  async create(dto: CreateLandImageDto, userId: number, file?: UploadedImage) {
    if (!file) throw new BadRequestException('Choose an image file to upload');
    await this.landsService.findOwnedLand(dto.land_id, userId);
    const count = await this.landImageRepository.countBy({ land_id: dto.land_id });
    if (count >= MAX_IMAGES_PER_LAND) throw new ConflictException(`A land can have at most ${MAX_IMAGES_PER_LAND} images`);
    const imageUrl = await this.saveFile(file);
    try {
      const image = this.landImageRepository.create({ land_id: dto.land_id, image_url: imageUrl });
      return await this.landImageRepository.save(image);
    } catch (error) {
      await this.deleteFile(imageUrl);
      throw error;
    }
  }

  async findByLand(landId: number) {
    await this.landsService.findOne(landId);
    return this.landImageRepository.find({ where: { land_id: landId }, order: { created_at: 'ASC' } });
  }

  async update(id: number, dto: UpdateLandImageDto, userId: number, file?: UploadedImage) {
    const image = await this.findOwnedImage(id, userId);
    if (!file) {
      if (!dto.image_url) throw new BadRequestException('Upload an image or provide image_url');
      image.image_url = dto.image_url;
      return this.landImageRepository.save(image);
    }
    const oldUrl = image.image_url;
    image.image_url = await this.saveFile(file);
    try {
      const saved = await this.landImageRepository.save(image);
      await this.deleteFile(oldUrl);
      return saved;
    } catch (error) {
      await this.deleteFile(image.image_url);
      throw error;
    }
  }

  async remove(id: number, userId: number) {
    const image = await this.findOwnedImage(id, userId);
    await this.landImageRepository.remove(image);
    await this.deleteFile(image.image_url);
    return { message: 'Image and its uploaded file deleted successfully' };
  }

  private async saveFile(file: UploadedImage) {
    const extension = IMAGE_EXTENSIONS[file.mimetype];
    if (!extension) throw new BadRequestException('Only JPEG, PNG, WebP, and GIF images are supported');
    if (file.size > MAX_IMAGE_BYTES) throw new BadRequestException('Image must be 5 MB or smaller');
    if (!this.hasValidSignature(file)) throw new BadRequestException('Image content does not match its file type');
    await mkdir(this.uploadDirectory, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(resolve(this.uploadDirectory, filename), file.buffer, { flag: 'wx' });
    return `${this.publicBaseUrl}/${filename}`;
  }

  private async deleteFile(imageUrl: string) {
    try {
      if (!imageUrl.startsWith(`${this.publicBaseUrl}/`)) return;
      const filename = basename(new URL(imageUrl).pathname);
      if (!filename || extname(filename) === '') return;
      await unlink(resolve(this.uploadDirectory, filename));
    } catch {
      // Remote/legacy URLs and already removed files need no local cleanup.
    }
  }

  private hasValidSignature(file: UploadedImage) {
    const data = file.buffer;
    switch (file.mimetype) {
      case 'image/jpeg': return data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
      case 'image/png': return data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      case 'image/gif': return data.length >= 6 && ['GIF87a', 'GIF89a'].includes(data.toString('ascii', 0, 6));
      case 'image/webp': return data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
      default: return false;
    }
  }

  private async findOwnedImage(id: number, userId: number) {
    const image = await this.landImageRepository.findOne({ where: { id }, relations: { land: true } });
    if (!image) throw new NotFoundException('Image not found');
    const profile = await this.landownerProfilesService.findByUserId(userId);
    if (image.land.landowner_id !== profile.id) throw new ForbiddenException('You can only manage images of your own land');
    return image;
  }
}
