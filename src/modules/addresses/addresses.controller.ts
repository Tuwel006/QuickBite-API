import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AddressesService } from './addresses.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';
import { GetUserId } from '@common/decorators/get-user.decorator';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';

@ApiTags('Addresses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  @ApiOperation({ summary: 'List user addresses' })
  list(@GetUserId() userId: string) {
    return this.addressesService.findAllByUser(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create new address' })
  create(@GetUserId() userId: string, @Body() dto: CreateAddressDto) {
    return this.addressesService.create(userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update address' })
  update(
    @GetUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressesService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete address' })
  remove(@GetUserId() userId: string, @Param('id') id: string) {
    return this.addressesService.remove(userId, id);
  }

  @Put('default/:id')
  @ApiOperation({ summary: 'Make address default' })
  makeDefault(@GetUserId() userId: string, @Param('id') id: string) {
    return this.addressesService.makeDefault(userId, id);
  }
}
