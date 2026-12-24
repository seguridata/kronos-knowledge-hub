import { useNavigate } from "react-router-dom";
import { useCreatePageMutation } from "@/features/page/queries/page-query";
import { buildPageUrl } from "@/features/page/page.utils";
import { useQueryEmit } from "@/features/websocket/use-query-emit";
import { ISpace } from "@/features/space/types/space.types";
import { SpaceTreeNode } from "@/features/page/tree/types";

/** Creates an empty root page in a space from outside that space (the page
 * tree of another space may be the one in memory) and opens it. */
export function useCreatePageInSpace() {
  const navigate = useNavigate();
  const emit = useQueryEmit();
  const mutation = useCreatePageMutation();

  const createPage = async (space: Pick<ISpace, "id" | "slug">) => {
    try {
      const page = await mutation.mutateAsync({ spaceId: space.id });
      const node: SpaceTreeNode = {
        id: page.id,
        slugId: page.slugId,
        name: "",
        position: page.position,
        spaceId: page.spaceId,
        parentPageId: page.parentPageId,
        hasChildren: false,
        children: [],
      };
      emit({
        operation: "addTreeNode",
        spaceId: space.id,
        // New pages go last; the receiving tree clamps the index.
        payload: { parentId: null, index: Number.MAX_SAFE_INTEGER, data: node },
      });
      navigate(buildPageUrl(space.slug, page.slugId, page.title));
    } catch {
      /* The page mutation already shows the error notification. */
    }
  };

  return { createPage, isCreating: mutation.isPending };
}
