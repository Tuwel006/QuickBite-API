import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { AddFavoriteDto } from './dto/favorite.dto';
import { GetUserId } from '@common/decorators/get-user.decorator';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';

@ApiTags('Favorites')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'List user favorites' })
  list(@GetUserId() userId: string) {
    return this.favoritesService.list(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Add a food to favorites' })
  add(@GetUserId() userId: string, @Body() dto: AddFavoriteDto) {
    return this.favoritesService.add(userId, dto.foodId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a favorite by its id' })
  remove(@GetUserId() userId: string, @Param('id') id: string) {
    return this.favoritesService.remove(userId, id);
  }
}
