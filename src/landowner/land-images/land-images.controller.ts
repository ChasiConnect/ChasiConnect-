import {Body,
        Controller,
        Delete,
        Get,
        Post,
        Put,
        Param,
        Patch,
        ParseIntPipe,
        Query,
        UseGuards } from '@nestjs/common';
import { UploadedFile, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth,
         ApiBody,
         ApiConsumes,
         ApiConflictResponse,
         ApiForbiddenResponse,
         ApiNotFoundResponse,
         ApiOperation,
         ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import {LandownerOnly} from '../../common/decorators/roles.decorator.js';
import {CurrentUser} from "../../common/decorators/current-user.decorator.js";
import {LandImagesService} from "./land-images.service.js";
import {CreateLandImageDto} from "./dto/create-land-image.dto.js";
import {UpdateLandImageDto} from "./dto/update-land-image.dto.js";

@ApiTags('Land Images')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)

export class LandImagesController {
    constructor(private readonly landImagesService: LandImagesService) {}

@Post('land-images')
@LandownerOnly()
@ApiConsumes('multipart/form-data')
@ApiBody({ schema: { type: 'object', required: ['land_id', 'image'], properties: { land_id: { type: 'integer', example: 1 }, image: { type: 'string', format: 'binary' } } } })
@UseInterceptors(FileInterceptor('image', {
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowed.includes(file.mimetype)) return callback(new BadRequestException('Only JPEG, PNG, WebP, and GIF images are supported'), false);
        callback(null, true);
    },
}))
@ApiOperation({ summary: 'Add a new image to my land' })
async create(
    @Body() dto: CreateLandImageDto,
    @CurrentUser('userId') userId: number,
    @UploadedFile() file: { mimetype: string; buffer: Buffer; originalname: string; size: number },
) {
    return await this.landImagesService.create(dto, userId, file);
}

@Get('lands/:id/images')
@ApiOperation({ summary: 'Get all images of a land' })
async findByLand(@Param('id', ParseIntPipe) landId: number) {
    return await this.landImagesService.findByLand(landId);
}

@Patch('land-images/:id')
@LandownerOnly()
@ApiConsumes('multipart/form-data')
@ApiBody({ schema: { type: 'object', properties: { image: { type: 'string', format: 'binary' }, image_url: { type: 'string', format: 'uri' } } } })
@UseInterceptors(FileInterceptor('image', {
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowed.includes(file.mimetype)) return callback(new BadRequestException('Only JPEG, PNG, WebP, and GIF images are supported'), false);
        callback(null, true);
    },
}))
@ApiOperation({ summary: 'Update an image URL' })
async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLandImageDto,
    @CurrentUser('userId') userId: number,
    @UploadedFile() file?: { mimetype: string; buffer: Buffer; originalname: string; size: number },
) {
    return await this.landImagesService.update(id, dto, userId, file);
}

@Delete('land-images/:id')
@LandownerOnly()
@ApiOperation({ summary: 'Delete an image' })
async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser('userId') userId: number,
) {
    return await this.landImagesService.remove(id, userId);
}
}
