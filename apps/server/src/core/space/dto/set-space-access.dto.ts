import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { SpaceIdDto } from './space-id.dto';
import { SpaceRole } from '../../../common/helpers/types/permission';

export const SPACE_ACCESS_MODES = ['workspace', 'restricted'] as const;
export type SpaceAccessMode = (typeof SPACE_ACCESS_MODES)[number];

export class SetSpaceAccessDto extends SpaceIdDto {
  /**
   * workspace: todos los miembros del workspace (grupo por defecto) acceden.
   * restricted: solo los grupos y usuarios añadidos como miembros del espacio.
   */
  @IsIn(SPACE_ACCESS_MODES)
  mode: SpaceAccessMode;

  /** Rol que reciben todos en modo `workspace` (no puede ser admin). */
  @IsOptional()
  @IsEnum(SpaceRole)
  role?: string;
}
