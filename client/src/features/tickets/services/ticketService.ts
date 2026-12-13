import axiosClient from "@/services/api/axiosClient";
import type { ApiResponse } from "@/types/api";
import type { Ticket, TicketActivity } from "@/types/ticket";
import type {
  AssignTicketPayload,
  CreateTicketPayload,
  TicketDetailData,
  TicketListData,
  TicketQueryParams,
  UpdateTicketPayload,
  UpdateTicketStatusPayload,
} from "../types";

function cleanQueryParams(params: TicketQueryParams): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};
  if (params.page) cleaned.page = params.page;
  if (params.limit) cleaned.limit = params.limit;
  if (params.search?.trim()) cleaned.search = params.search.trim();
  if (params.status) cleaned.status = params.status;
  if (params.priority) cleaned.priority = params.priority;
  if (params.category) cleaned.category = params.category;
  if (params.assignedTo) cleaned.assignedTo = params.assignedTo;
  return cleaned;
}

export const ticketService = {
  async getTickets(params: TicketQueryParams = {}, signal?: AbortSignal): Promise<TicketListData> {
    const { data } = await axiosClient.get<ApiResponse<TicketListData>>("/tickets", {
      params: cleanQueryParams(params),
      signal,
    });
    return data.data;
  },

  async getTicketById(id: string, signal?: AbortSignal): Promise<TicketDetailData> {
    const { data } = await axiosClient.get<ApiResponse<TicketDetailData>>(`/tickets/${id}`, {
      signal,
    });
    return data.data;
  },

  async getTicketActivities(id: string, signal?: AbortSignal): Promise<TicketActivity[]> {
    const { data } = await axiosClient.get<ApiResponse<{ activities: TicketActivity[] }>>(
      `/tickets/${id}/activities`,
      { signal }
    );
    return data.data.activities;
  },

  async createTicket(payload: CreateTicketPayload): Promise<Ticket> {
    const { data } = await axiosClient.post<ApiResponse<{ ticket: Ticket }>>("/tickets", payload);
    return data.data.ticket;
  },

  async updateTicket(id: string, payload: UpdateTicketPayload): Promise<Ticket> {
    const { data } = await axiosClient.put<ApiResponse<{ ticket: Ticket }>>(
      `/tickets/${id}`,
      payload
    );
    return data.data.ticket;
  },

  async assignTicket(id: string, payload: AssignTicketPayload): Promise<Ticket> {
    const { data } = await axiosClient.patch<ApiResponse<{ ticket: Ticket }>>(
      `/tickets/${id}/assign`,
      payload
    );
    return data.data.ticket;
  },

  async updateTicketStatus(id: string, payload: UpdateTicketStatusPayload): Promise<Ticket> {
    const { data } = await axiosClient.patch<ApiResponse<{ ticket: Ticket }>>(
      `/tickets/${id}/status`,
      payload
    );
    return data.data.ticket;
  },

  async deleteTicket(id: string): Promise<{ deletedTicketId: string }> {
    const { data } = await axiosClient.delete<ApiResponse<{ deletedTicketId: string }>>(
      `/tickets/${id}`
    );
    return data.data;
  },
};
