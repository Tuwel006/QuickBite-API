import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RestaurantsService } from './restaurants.service';
import { FindRestaurantsDto, NearbyRestaurantsDto } from './dto/restaurant.dto';
import { Public } from '@common/decorators/public.decorator';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { FoodsService } from '../foods/foods.service';

@ApiTags('Restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(
    private readonly restaurantsService: RestaurantsService,
    private readonly foodsService: FoodsService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List restaurants with pagination, sort, search' })
  list(@Query() dto: FindRestaurantsDto) {
    return this.restaurantsService.findAll(dto);
  }

  @Public()
  @Get('popular')
  @ApiOperation({ summary: 'List popular restaurants' })
  popular() {
    return this.restaurantsService.popular(10);
  }

  @Public()
  @Get('nearby')
  @ApiOperation({ summary: 'Find restaurants near coordinates' })
  nearby(@Query() dto: NearbyRestaurantsDto) {
    return this.restaurantsService.nearby(dto);
  }

  @Public()
  @Get('search')
  @ApiOperation({ summary: 'Search restaurants by name or cuisine' })
  search(@Query('q') q: string) {
    return this.restaurantsService.search(q || '');
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get restaurant detail' })
  detail(@Param('id') id: string) {
    return this.restaurantsService.findOne(id);
  }

  @Public()
  @Get(':id/menu')
  @ApiOperation({ summary: 'Get the menu (foods) of a restaurant' })
  menu(@Param('id') id: string) {
    return this.foodsService.findByRestaurant(id);
  }
}
