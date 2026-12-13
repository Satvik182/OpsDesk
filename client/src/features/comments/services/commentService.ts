import axiosClient from "@/services/api/axiosClient";
import type { ApiResponse } from "@/types/api";
import type { Comment } from "@/types/ticket";

export const commentService = {
  async getComments(ticketId: string, signal?: AbortSignal): Promise<Comment[]> {
    const { data } = await axiosClient.get<ApiResponse<{ comments: Comment[] }>>(
      `/tickets/${ticketId}/comments`,
      { signal }
    );
    return data.data.comments;
  },

  async addComment(ticketId: string, message: string): Promise<Comment> {
    const { data } = await axiosClient.post<ApiResponse<{ comment: Comment }>>(
      `/tickets/${ticketId}/comments`,
      { message }
    );
    return data.data.comment;
  },
};
