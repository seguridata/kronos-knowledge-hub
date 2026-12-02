import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../../common/decorators/auth-user.decorator';
import { AuthWorkspace } from '../../../common/decorators/auth-workspace.decorator';
import { User, Workspace } from '@docmost/db/types/entity.types';
import { PaginationOptions } from '@docmost/db/pagination/pagination-options';
import { PagePermissionService } from './page-permission.service';
import {
  AddPagePermissionDto,
  PagePermissionPageDto,
  RemovePagePermissionDto,
  UpdatePagePermissionRoleDto,
} from './page-permission.dto';

@UseGuards(JwtAuthGuard)
@Controller('pages')
export class PagePermissionController {
  constructor(private readonly service: PagePermissionService) {}

  @HttpCode(HttpStatus.OK)
  @Post('permission-info')
  info(
    @Body() dto: PagePermissionPageDto,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.getInfo(dto.pageId, user, workspace.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('permissions')
  list(
    @Body() dto: PagePermissionPageDto,
    @Body() pagination: PaginationOptions,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.list(dto.pageId, pagination, user, workspace.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('restrict')
  restrict(
    @Body() dto: PagePermissionPageDto,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.restrict(dto.pageId, user, workspace.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('remove-restriction')
  removeRestriction(
    @Body() dto: PagePermissionPageDto,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.removeRestriction(dto.pageId, user, workspace.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('add-permission')
  add(
    @Body() dto: AddPagePermissionDto,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.addPermissions(dto, user, workspace.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('remove-permission')
  remove(
    @Body() dto: RemovePagePermissionDto,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.removePermissions(dto, user, workspace.id);
  }

  @HttpCode(HttpStatus.OK)
  @Post('update-permission')
  update(
    @Body() dto: UpdatePagePermissionRoleDto,
    @AuthUser() user: User,
    @AuthWorkspace() workspace: Workspace,
  ) {
    return this.service.updateRole(dto, user, workspace.id);
  }
}
