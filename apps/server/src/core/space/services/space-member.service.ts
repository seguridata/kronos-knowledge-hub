import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaginationOptions } from '@docmost/db/pagination/pagination-options';
import { KyselyDB, KyselyTransaction } from '@docmost/db/types/kysely.types';
import { SpaceMemberRepo } from '@docmost/db/repos/space/space-member.repo';
import { GroupUserRepo } from '@docmost/db/repos/group/group-user.repo';
import { AddSpaceMembersDto } from '../dto/add-space-members.dto';
import { InjectKysely } from 'nestjs-kysely';
import { Space, SpaceMember, User } from '@docmost/db/types/entity.types';
import { SpaceRepo } from '@docmost/db/repos/space/space.repo';
import { GroupRepo } from '@docmost/db/repos/group/group.repo';
import { SetSpaceAccessDto } from '../dto/set-space-access.dto';
import { RemoveSpaceMemberDto } from '../dto/remove-space-member.dto';
import { UpdateSpaceMemberRoleDto } from '../dto/update-space-member-role.dto';
import { SpaceRole } from '../../../common/helpers/types/permission';
import { CursorPaginationResult } from '@docmost/db/pagination/cursor-pagination';
import { WatcherRepo } from '@docmost/db/repos/watcher/watcher.repo';
import { FavoriteRepo } from '@docmost/db/repos/favorite/favorite.repo';
import { executeTx } from '@docmost/db/utils';
import { AuditEvent, AuditResource } from '../../../common/events/audit-events';
import {
  AUDIT_SERVICE,
  IAuditService,
} from '../../../integrations/audit/audit.service';

@Injectable()
export class SpaceMemberService {
  constructor(
    private spaceMemberRepo: SpaceMemberRepo,
    private groupUserRepo: GroupUserRepo,
    private spaceRepo: SpaceRepo,
    private watcherRepo: WatcherRepo,
    private favoriteRepo: FavoriteRepo,
    private groupRepo: GroupRepo,
    @InjectKysely() private readonly db: KyselyDB,
    @Inject(AUDIT_SERVICE) private readonly auditService: IAuditService,
  ) {}

  async addUserToSpace(
    userId: string,
    spaceId: string,
    role: string,
    workspaceId: string,
    trx?: KyselyTransaction,
  ): Promise<void> {
    //if (existingSpaceUser) {
    //           throw new BadRequestException('User already added to this space');
    //         }
    await this.spaceMemberRepo.insertSpaceMember(
      {
        userId: userId,
        spaceId: spaceId,
        role: role,
      },
      trx,
    );
  }

  async addGroupToSpace(
    groupId: string,
    spaceId: string,
    role: string,
    workspaceId: string,
    trx?: KyselyTransaction,
  ): Promise<void> {
    await this.spaceMemberRepo.insertSpaceMember(
      {
        groupId: groupId,
        spaceId: spaceId,
        role: role,
      },
      trx,
    );
  }

  /*
   * get members of a space.
   * can be a group or user
   */
  async getSpaceMembers(
    spaceId: string,
    workspaceId: string,
    pagination: PaginationOptions,
  ): Promise<CursorPaginationResult<any>> {
    const space = await this.spaceRepo.findById(spaceId, workspaceId);
    if (!space) {
      throw new NotFoundException('Space not found');
    }

    return await this.spaceMemberRepo.getSpaceMembersPaginated(
      spaceId,
      pagination,
    );
  }

  async addMembersToSpaceBatch(
    dto: AddSpaceMembersDto,
    authUser: User,
    workspaceId: string,
  ): Promise<void> {

    const space = await this.spaceRepo.findById(dto.spaceId, workspaceId);
    if (!space) {
      throw new NotFoundException('Space not found');
    }

    // make sure we have valid workspace users
    const validUsersQuery = this.db
      .selectFrom('users')
      .select(['id', 'name'])
      .where('users.id', 'in', dto.userIds)
      .where('users.workspaceId', '=', workspaceId)
      // using this because we can not use easily use onConflict with two unique indexes.
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('spaceMembers')
              .select('id')
              .whereRef('spaceMembers.userId', '=', 'users.id')
              .where('spaceMembers.spaceId', '=', dto.spaceId),
          ),
        ),
      );

    const validGroupsQuery = this.db
      .selectFrom('groups')
      .select(['id', 'name'])
      .where('groups.id', 'in', dto.groupIds)
      .where('groups.workspaceId', '=', workspaceId)
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom('spaceMembers')
              .select('id')
              .whereRef('spaceMembers.groupId', '=', 'groups.id')
              .where('spaceMembers.spaceId', '=', dto.spaceId),
          ),
        ),
      );

    let validUsers = [],
      validGroups = [];
    if (dto.userIds && dto.userIds.length > 0) {
      validUsers = await validUsersQuery.execute();
    }
    if (dto.groupIds && dto.groupIds.length > 0) {
      validGroups = await validGroupsQuery.execute();
    }

    const usersToAdd = [];
    for (const user of validUsers) {
      usersToAdd.push({
        spaceId: dto.spaceId,
        userId: user.id,
        role: dto.role,
        addedById: authUser.id,
      });
    }

    const groupsToAdd = [];
    for (const group of validGroups) {
      groupsToAdd.push({
        spaceId: dto.spaceId,
        groupId: group.id,
        role: dto.role,
        addedById: authUser.id,
      });
    }

    const membersToAdd = [...usersToAdd, ...groupsToAdd];

    if (membersToAdd.length > 0) {
      await this.spaceMemberRepo.insertSpaceMember(membersToAdd);

      // Audit log for each member added
      for (const user of validUsers) {
        this.auditService.log({
          event: AuditEvent.SPACE_MEMBER_ADDED,
          resourceType: AuditResource.SPACE_MEMBER,
          resourceId: dto.spaceId,
          spaceId: dto.spaceId,
          changes: {
            after: { role: dto.role },
          },
          metadata: {
            spaceId: dto.spaceId,
            spaceName: space.name,
            userId: user.id,
            userName: user.name,
            memberType: 'user',
          },
        });
      }

      for (const group of validGroups) {
        this.auditService.log({
          event: AuditEvent.SPACE_MEMBER_ADDED,
          resourceType: AuditResource.SPACE_MEMBER,
          resourceId: dto.spaceId,
          spaceId: dto.spaceId,
          changes: {
            after: { role: dto.role },
          },
          metadata: {
            spaceId: dto.spaceId,
            spaceName: space.name,
            groupId: group.id,
            groupName: group.name,
            memberType: 'group',
          },
        });
      }
    }
  }

  async removeMemberFromSpace(
    dto: RemoveSpaceMemberDto,
    workspaceId: string,
  ): Promise<void> {
    const space = await this.spaceRepo.findById(dto.spaceId, workspaceId);
    if (!space) {
      throw new NotFoundException('Space not found');
    }

    let spaceMember: SpaceMember = null;

    if (dto.userId) {
      spaceMember = await this.spaceMemberRepo.getSpaceMemberByTypeId(
        dto.spaceId,
        {
          userId: dto.userId,
        },
      );
    } else if (dto.groupId) {
      spaceMember = await this.spaceMemberRepo.getSpaceMemberByTypeId(
        dto.spaceId,
        {
          groupId: dto.groupId,
        },
      );
    } else {
      throw new BadRequestException(
        'Please provide a valid userId or groupId to remove',
      );
    }

    if (!spaceMember) {
      throw new NotFoundException('Space membership not found');
    }

    if (spaceMember.role === SpaceRole.ADMIN) {
      await this.validateLastAdmin(dto.spaceId);
    }

    let affectedUserIds: string[] = [];
    if (dto.userId) {
      affectedUserIds = [dto.userId];
    } else if (dto.groupId) {
      affectedUserIds = await this.groupUserRepo.getUserIdsByGroupId(
        dto.groupId,
      );
    }

    await executeTx(this.db, async (trx) => {
      await this.spaceMemberRepo.removeSpaceMemberById(
        spaceMember.id,
        dto.spaceId,
        { trx },
      );

      await this.watcherRepo.deleteByUsersWithoutSpaceAccess(
        affectedUserIds,
        dto.spaceId,
        { trx },
      );

      await this.favoriteRepo.deleteByUsersWithoutSpaceAccess(
        affectedUserIds,
        dto.spaceId,
        { trx },
      );
    });

    this.auditService.log({
      event: AuditEvent.SPACE_MEMBER_REMOVED,
      resourceType: AuditResource.SPACE_MEMBER,
      resourceId: dto.spaceId,
      spaceId: dto.spaceId,
      changes: {
        before: { role: spaceMember.role },
      },
      metadata: {
        spaceId: dto.spaceId,
        spaceName: space.name,
        userId: spaceMember.userId,
        groupId: spaceMember.groupId,
        memberType: spaceMember.userId ? 'user' : 'group',
      },
    });
  }

  async updateSpaceMemberRole(
    dto: UpdateSpaceMemberRoleDto,
    workspaceId: string,
  ): Promise<void> {
    const space = await this.spaceRepo.findById(dto.spaceId, workspaceId);
    if (!space) {
      throw new NotFoundException('Space not found');
    }

    let spaceMember: SpaceMember = null;

    if (dto.userId) {
      spaceMember = await this.spaceMemberRepo.getSpaceMemberByTypeId(
        dto.spaceId,
        {
          userId: dto.userId,
        },
      );
    } else if (dto.groupId) {
      spaceMember = await this.spaceMemberRepo.getSpaceMemberByTypeId(
        dto.spaceId,
        {
          groupId: dto.groupId,
        },
      );
    } else {
      throw new BadRequestException(
        'Please provide a valid userId or groupId to remove',
      );
    }

    if (!spaceMember) {
      throw new NotFoundException('Space membership not found');
    }

    if (spaceMember.role === dto.role) {
      return;
    }

    if (spaceMember.role === SpaceRole.ADMIN) {
      await this.validateLastAdmin(dto.spaceId);
    }

    await this.spaceMemberRepo.updateSpaceMember(
      { role: dto.role },
      spaceMember.id,
      dto.spaceId,
    );

    this.auditService.log({
      event: AuditEvent.SPACE_MEMBER_ROLE_CHANGED,
      resourceType: AuditResource.SPACE_MEMBER,
      resourceId: dto.spaceId,
      spaceId: dto.spaceId,
      changes: {
        before: { role: spaceMember.role },
        after: { role: dto.role },
      },
      metadata: {
        spaceId: dto.spaceId,
        spaceName: space.name,
        userId: spaceMember.userId,
        groupId: spaceMember.groupId,
        memberType: spaceMember.userId ? 'user' : 'group',
      },
    });
  }

  /**
   * Modo de acceso del espacio, derivado de sus miembros: si el grupo por
   * defecto (todo el workspace) es miembro, el espacio es "workspace";
   * si no, es "restricted" (solo quien esté añadido).
   */
  async getAccessMode(
    spaceId: string,
    workspaceId: string,
  ): Promise<{ accessMode: 'workspace' | 'restricted'; workspaceRole?: string }> {
    const defaultGroup = await this.groupRepo.getDefaultGroup(
      workspaceId,
      undefined,
    );
    if (!defaultGroup) return { accessMode: 'restricted' };

    const member = await this.spaceMemberRepo.getSpaceMemberByTypeId(spaceId, {
      groupId: defaultGroup.id,
    });
    return member
      ? { accessMode: 'workspace', workspaceRole: member.role }
      : { accessMode: 'restricted' };
  }

  async setSpaceAccess(
    dto: SetSpaceAccessDto,
    workspaceId: string,
    trx?: KyselyTransaction,
  ): Promise<{ accessMode: 'workspace' | 'restricted'; workspaceRole?: string }> {
    const space = await this.spaceRepo.findById(dto.spaceId, workspaceId);
    if (!space) {
      throw new NotFoundException('Space not found');
    }
    if (space.isPersonal) {
      throw new BadRequestException('Personal spaces are always private');
    }

    const defaultGroup = await this.groupRepo.getDefaultGroup(
      workspaceId,
      trx,
    );
    if (!defaultGroup) {
      throw new NotFoundException('Default workspace group not found');
    }

    const existing = await this.spaceMemberRepo.getSpaceMemberByTypeId(
      dto.spaceId,
      { groupId: defaultGroup.id },
    );

    if (dto.mode === 'workspace') {
      const role = dto.role ?? SpaceRole.READER;
      if (role === SpaceRole.ADMIN) {
        throw new BadRequestException(
          'Workspace-wide access cannot grant the admin role',
        );
      }
      if (!existing) {
        await this.addGroupToSpace(
          defaultGroup.id,
          dto.spaceId,
          role,
          workspaceId,
          trx,
        );
      } else if (existing.role !== role) {
        await this.spaceMemberRepo.updateSpaceMember(
          { role },
          existing.id,
          dto.spaceId,
        );
      }
    } else if (existing) {
      // Quitar al grupo por defecto: nadie más que los miembros explícitos.
      const affectedUserIds = await this.groupUserRepo.getUserIdsByGroupId(
        defaultGroup.id,
      );
      await executeTx(
        this.db,
        async (trx) => {
          await this.spaceMemberRepo.removeSpaceMemberById(
            existing.id,
            dto.spaceId,
            { trx },
          );
          await this.watcherRepo.deleteByUsersWithoutSpaceAccess(
            affectedUserIds,
            dto.spaceId,
            { trx },
          );
          await this.favoriteRepo.deleteByUsersWithoutSpaceAccess(
            affectedUserIds,
            dto.spaceId,
            { trx },
          );
        },
        trx,
      );
    }

    this.auditService.log({
      event: AuditEvent.SPACE_UPDATED,
      resourceType: AuditResource.SPACE,
      resourceId: dto.spaceId,
      spaceId: dto.spaceId,
      changes: {
        before: { accessMode: existing ? 'workspace' : 'restricted' },
        after: { accessMode: dto.mode },
      },
    });

    return this.getAccessMode(dto.spaceId, workspaceId);
  }

  async validateLastAdmin(spaceId: string): Promise<void> {
    const spaceOwnerCount = await this.spaceMemberRepo.roleCountBySpaceId(
      SpaceRole.ADMIN,
      spaceId,
    );
    if (spaceOwnerCount === 1) {
      throw new BadRequestException(
        'There must be at least one space admin with full access',
      );
    }
  }

  async getUserSpaces(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<CursorPaginationResult<Space>> {
    return this.spaceMemberRepo.getUserSpaces(userId, pagination);
  }
}
