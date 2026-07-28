import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Put,
  Query,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { User } from '@app/auth/decorators';
import {
  GetMostActiveUsersQueryDto,
  GetUsersQueryDto,
  GetUsersResponseDto,
  UserDto,
  UserMyResponseDto,
} from './dtos';
import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { GetMostActiveUsersResponseDto } from './dtos/get-most-active-users-response.dto';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import {
  toUserMyResponseDto,
  toUserResponseDto,
} from './dtos/user-response.mapper';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('my')
  @ApiOperation({
    summary: 'Get current user data',
  })
  @ApiBearerAuth()
  @ApiOkResponse({
    type: UserMyResponseDto,
    description: 'Current user data',
  })
  async getMyUser(@User('id') userId: string): Promise<UserMyResponseDto> {
    const user = await this.usersService.findOneBy({
      id: userId,
    });
    if (!user) {
      throw new NotFoundException("User's data not found!");
    }

    return toUserMyResponseDto(user);
  }

  @Get()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(30 * 1000) // 30 seconds
  @ApiOperation({
    summary: 'Get cursor paginated users data with optional username filter',
  })
  @ApiBearerAuth()
  @ApiOkResponse({
    type: GetUsersResponseDto,
    description: 'Cursor paginated users data',
  })
  async getUsers(
    @Query(new ValidationPipe({ transform: true })) query: GetUsersQueryDto,
  ): Promise<GetUsersResponseDto> {
    const { data, ...cursors } = await this.usersService.findAll(query);
    if (query.username && data.length === 0) {
      throw new NotFoundException("User's data not found!");
    }
    return {
      data: data.map(toUserResponseDto),
      ...cursors,
    };
  }

  @Get('most-active')
  @ApiOperation({
    summary:
      'Get cursor paginated most active users data with optional ageFrom and ageTo filters',
  })
  @ApiBearerAuth()
  @ApiOkResponse({
    type: GetMostActiveUsersResponseDto,
    description: 'Cursor paginated most active users data',
  })
  async getMostActiveUsers(
    @Query(new ValidationPipe({ transform: true }))
    query: GetMostActiveUsersQueryDto,
  ): Promise<GetMostActiveUsersResponseDto> {
    return await this.usersService.findMostActive(query);
  }

  @ApiOperation({
    summary: 'Updates current user data',
  })
  @ApiBearerAuth()
  @Put('my')
  @ApiOkResponse({
    description: 'Current user data was updated',
  })
  async updateMyUser(
    @User('id') userId: string,
    @Body(ValidationPipe) userDto: UserDto,
  ) {
    await this.usersService.updateUser(userId, userDto);
  }

  @Delete('my')
  @ApiOperation({
    summary: 'Soft deletes current user',
  })
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'Current user was soft deleted',
  })
  async deleteMyUser(@User('id') userId: string) {
    await this.usersService.deleteUser(userId);
  }
}

// sender 019e7ea7-401b-7311-9237-f4ab4c9c54d7
// recipient 019e7ea7-af59-7687-8ed5-e6a1850c78e5
