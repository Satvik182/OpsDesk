import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { commentService } from "../services/commentService";

export function useTicketComments(ticketId: string) {
  return useQuery({
    queryKey: queryKeys.comments.list(ticketId),
    queryFn: ({ signal }) => commentService.getComments(ticketId, signal),
    enabled: Boolean(ticketId),
  });
}

export function useAddCommentMutation(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (message: string) => commentService.addComment(ticketId, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments.list(ticketId) });
    },
  });
}
