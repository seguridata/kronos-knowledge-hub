import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { PagePermissionRole } from '../../../common/helpers/types/permission';

export class PagePermissionPageDto {
  @IsString()
  @IsNotEmpty()
  pageId: string;
}

export class AddPagePermissionDto extends PagePermissionPageDto {
  @IsEnum(PagePermissionRole)
  role: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(25)
  @IsUUID('all', { each: true })
  userIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(25)
  @IsUUID('all', { each: true })
  groupIds?: string[];
}

export class RemovePagePermissionDto extends PagePermissionPageDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(25)
  @IsUUID('all', { each: true })
  userIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(25)
  @IsUUID('all', { each: true })
  groupIds?: string[];
}

export class UpdatePagePermissionRoleDto extends PagePermissionPageDto {
  @IsEnum(PagePermissionRole)
  role: string;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsUUID()
  groupId?: string;
}
