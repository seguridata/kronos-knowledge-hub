import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { KyselyDB } from '@docmost/db/types/kysely.types';
import { executeTx } from '@docmost/db/utils';
import { Page, User } from '@docmost/db/types/entity.types';
import { PageRepo } from '@docmost/db/repos/page/page.repo';
import { PagePermissionRepo } from '@docmost/db/repos/page/page-permission.repo';
import { SpaceMemberRepo } from '@docmost/db/repos/space/space-member.repo';
import { GroupRepo } from '@docmost/db/repos/group/group.repo';
import { PaginationOptions } from '@docmost/db/pagination/pagination-options';
import {
  PageAccessLevel,
  PagePermissionRole,
} from '../../../common/helpers/types/permission';
import { PageAccessService } from '../page-access/page-access.service';
import { AuditEvent, AuditResource } from '../../../common/events/audit-events';
import {
  AUDIT_SERVICE,
  IAuditService,
} from '../../../integrations/audit/audit.service';
import {
  AddPagePermissionDto,
  RemovePagePermissionDto,
  UpdatePagePermissionRoleDto,
} from './page-permission.dto';

/**
 * Privacidad por página (implementación propia de Kronos).
 *
 * Reglas:
 *  - El permiso del espacio manda: para tocar una página hay que ser miembro
 *    del espacio (lo valida PageAccessService antes de mirar la página).
 *  - Una página "restringida" solo la ven/editan los usuarios y grupos de su
 *    lista (`page_permissions`); la restricción se hereda a las subpáginas.
 *  - Nadie (ni admins del espacio) la ve sin estar en la lista.
 *  - Una página nunca puede dar acceso a quien no pertenece al espacio.
 */
@Injectable()
export class PagePermissionService {
  constructor(
    @InjectKysely() private readonly db: KyselyDB,
    private readonly pageRepo: PageRepo,
    private readonly pagePermissionRepo: PagePermissionRepo,
    private readonly pageAccessService: PageAccessService,
    private readonly spaceMemberRepo: SpaceMemberRepo,
    private readonly groupRepo: GroupRepo,
    @Inject(AUDIT_SERVICE) private readonly auditService: IAuditService,
  ) {}

  /** Carga la página validando workspace y que el usuario pueda verla. */
  private async loadPageForView(
    pageId: string,
    user: User,
    workspaceId: string,
  ): Promise<Page> {
    const page = await this.pageRepo.findById(pageId);
    if (!page || page.workspaceId !== workspaceId) {
      throw new NotFoundException('Page not found');
    }
    await this.pageAccessService.validateCanView(page, user);
    return page;
  }

  /** Carga la página exigiendo permiso de edición (escritor de página o espacio). */
  private async loadPageForManage(
    pageId: string,
    user: User,
    workspaceId: string,
  ): Promise<Page> {
    const page = await this.pageRepo.findById(pageId);
    if (!page || page.workspaceId !== workspaceId) {
      throw new NotFoundException('Page not found');
    }
    await this.pageAccessService.validateCanEdit(page, user);
    return page;
  }

  async getInfo(pageId: string, user: User, workspaceId: string) {
    const page = await this.loadPageForView(pageId, user, workspaceId);

    const level = await this.pagePermissionRepo.getUserPageAccessLevel(
      user.id,
      page.id,
    );
    const access = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );

    let inheritedFrom: { id: string; slugId: string; title: string } | undefined;
    if (level.hasInheritedRestriction && page.parentPageId) {
      const ancestor = await this.pagePermissionRepo.findRestrictedAncestor(
        page.parentPageId,
      );
      if (ancestor) {
        const ancestorPage = await this.pageRepo.findById(ancestor.pageId);
        if (ancestorPage) {
          inheritedFrom = {
            id: ancestorPage.id,
            slugId: ancestorPage.slugId,
            title: ancestorPage.title,
          };
        }
      }
    }

    let canEdit = level.canEdit;
    if (!level.hasAnyRestriction) {
      // Sin restricciones decide el rol en el espacio.
      try {
        await this.pageAccessService.validateCanEdit(page, user);
        canEdit = true;
      } catch {
        canEdit = false;
      }
    }

    return {
      restrictionId: access?.id,
      hasDirectRestriction: level.hasDirectRestriction,
      hasInheritedRestriction: level.hasInheritedRestriction,
      inheritedFrom,
      userAccess: {
        canView: level.canAccess,
        canEdit,
        canManage: canEdit,
      },
    };
  }

  async list(
    pageId: string,
    pagination: PaginationOptions,
    user: User,
    workspaceId: string,
  ) {
    const page = await this.loadPageForView(pageId, user, workspaceId);
    const access = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );
    if (!access) {
      return {
        items: [],
        meta: { limit: pagination.limit, hasNextPage: false, hasPrevPage: false },
      };
    }
    return this.pagePermissionRepo.getPagePermissionsPaginated(
      access.id,
      pagination,
    );
  }

  /**
   * Restringe la página. Quien la restringe queda como escritor, así que
   * "solo yo" equivale a página privada.
   */
  async restrict(pageId: string, user: User, workspaceId: string) {
    const page = await this.loadPageForManage(pageId, user, workspaceId);

    const existing = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );
    if (existing) return;

    await executeTx(this.db, async (trx) => {
      const access = await this.pagePermissionRepo.insertPageAccess(
        {
          pageId: page.id,
          workspaceId: page.workspaceId,
          spaceId: page.spaceId,
          accessLevel: PageAccessLevel.RESTRICTED,
          creatorId: user.id,
        },
        trx,
      );
      await this.pagePermissionRepo.insertPagePermissions(
        [
          {
            pageAccessId: access.id,
            userId: user.id,
            role: PagePermissionRole.WRITER,
            addedById: user.id,
          },
        ],
        trx,
      );
    });

    this.auditService.log({
      event: AuditEvent.PAGE_RESTRICTED,
      resourceType: AuditResource.PAGE,
      resourceId: page.id,
      spaceId: page.spaceId,
    });
  }

  async removeRestriction(pageId: string, user: User, workspaceId: string) {
    const page = await this.loadPageForManage(pageId, user, workspaceId);
    const existing = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );
    if (!existing) return;

    await this.pagePermissionRepo.deletePageAccess(page.id);

    this.auditService.log({
      event: AuditEvent.PAGE_RESTRICTION_REMOVED,
      resourceType: AuditResource.PAGE,
      resourceId: page.id,
      spaceId: page.spaceId,
    });
  }

  async addPermissions(
    dto: AddPagePermissionDto,
    user: User,
    workspaceId: string,
  ) {
    const userIds = [...new Set(dto.userIds ?? [])];
    const groupIds = [...new Set(dto.groupIds ?? [])];
    if (userIds.length === 0 && groupIds.length === 0) {
      throw new BadRequestException('userIds or groupIds is required');
    }

    const page = await this.loadPageForManage(dto.pageId, user, workspaceId);
    const access = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );
    if (!access) {
      throw new BadRequestException('Page is not restricted');
    }

    // La página nunca puede abrir lo que el espacio niega: solo usuarios
    // con acceso al espacio, y solo grupos del workspace.
    const allowedUsers = await this.spaceMemberRepo.getUserIdsWithSpaceAccess(
      userIds,
      page.spaceId,
    );
    const validUserIds = userIds.filter((id) => allowedUsers.has(id));
    if (validUserIds.length !== userIds.length) {
      throw new BadRequestException(
        'Some users do not have access to this space',
      );
    }

    const validGroupIds: string[] = [];
    for (const groupId of groupIds) {
      const group = await this.groupRepo.findById(groupId, workspaceId);
      if (!group) throw new BadRequestException('Group not found');
      validGroupIds.push(group.id);
    }

    await executeTx(this.db, async (trx) => {
      // Reemplaza el rol si ya existía.
      await this.pagePermissionRepo.deletePagePermissionsByUserIds(
        access.id,
        validUserIds,
        trx,
      );
      await this.pagePermissionRepo.deletePagePermissionsByGroupIds(
        access.id,
        validGroupIds,
        trx,
      );
      await this.pagePermissionRepo.insertPagePermissions(
        [
          ...validUserIds.map((id) => ({
            pageAccessId: access.id,
            userId: id,
            role: dto.role,
            addedById: user.id,
          })),
          ...validGroupIds.map((id) => ({
            pageAccessId: access.id,
            groupId: id,
            role: dto.role,
            addedById: user.id,
          })),
        ],
        trx,
      );
    });

    this.auditService.log({
      event: AuditEvent.PAGE_PERMISSION_ADDED,
      resourceType: AuditResource.PAGE,
      resourceId: page.id,
      spaceId: page.spaceId,
      changes: { after: { role: dto.role } },
      metadata: { userIds: validUserIds, groupIds: validGroupIds },
    });
  }

  async removePermissions(
    dto: RemovePagePermissionDto,
    user: User,
    workspaceId: string,
  ) {
    const userIds = dto.userIds ?? [];
    const groupIds = dto.groupIds ?? [];
    if (userIds.length === 0 && groupIds.length === 0) {
      throw new BadRequestException('userIds or groupIds is required');
    }

    const page = await this.loadPageForManage(dto.pageId, user, workspaceId);
    const access = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );
    if (!access) throw new BadRequestException('Page is not restricted');

    await executeTx(this.db, async (trx) => {
      await this.pagePermissionRepo.deletePagePermissionsByUserIds(
        access.id,
        userIds,
        trx,
      );
      await this.pagePermissionRepo.deletePagePermissionsByGroupIds(
        access.id,
        groupIds,
        trx,
      );
      // Debe quedar al menos un escritor, si no nadie podría administrarla.
      const writers = await this.pagePermissionRepo.countWritersByPageAccessId(
        access.id,
        { trx },
      );
      if (writers === 0) {
        throw new BadRequestException(
          'The page must keep at least one writer',
        );
      }
    });

    this.auditService.log({
      event: AuditEvent.PAGE_PERMISSION_REMOVED,
      resourceType: AuditResource.PAGE,
      resourceId: page.id,
      spaceId: page.spaceId,
      metadata: { userIds, groupIds },
    });
  }

  async updateRole(
    dto: UpdatePagePermissionRoleDto,
    user: User,
    workspaceId: string,
  ) {
    if (!dto.userId && !dto.groupId) {
      throw new BadRequestException('userId or groupId is required');
    }
    const page = await this.loadPageForManage(dto.pageId, user, workspaceId);
    const access = await this.pagePermissionRepo.findPageAccessByPageId(
      page.id,
    );
    if (!access) throw new BadRequestException('Page is not restricted');

    await executeTx(this.db, async (trx) => {
      await this.pagePermissionRepo.updatePagePermissionRole(
        access.id,
        dto.role,
        { userId: dto.userId, groupId: dto.groupId },
        trx,
      );
      const writers = await this.pagePermissionRepo.countWritersByPageAccessId(
        access.id,
        { trx },
      );
      if (writers === 0) {
        throw new ForbiddenException(
          'The page must keep at least one writer',
        );
      }
    });

    this.auditService.log({
      event: AuditEvent.PAGE_PERMISSION_ADDED,
      resourceType: AuditResource.PAGE,
      resourceId: page.id,
      spaceId: page.spaceId,
      changes: { after: { role: dto.role } },
      metadata: { userId: dto.userId, groupId: dto.groupId },
    });
  }
}
