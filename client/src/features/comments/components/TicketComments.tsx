import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { RoleBadge } from "@/components/common/RoleBadge";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { commentSchema, type CommentFormValues } from "@/features/tickets/schemas/ticketSchemas";
import { getErrorMessage } from "@/services/api/apiError";
import { formatDateTime, getInitials } from "@/utils/formatters";
import { useAddCommentMutation, useTicketComments } from "../hooks/useComments";

export function TicketComments({ ticketId }: { ticketId: string }) {
  const commentsQuery = useTicketComments(ticketId);
  const addCommentMutation = useAddCommentMutation(ticketId);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { message: "" },
  });

  const messageValue = watch("message");

  const onSubmit = async (values: CommentFormValues) => {
    try {
      await addCommentMutation.mutateAsync(values.message.trim());
      reset();
      toast.success("Comment posted");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to post comment"));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Conversation</CardTitle>
        <CardDescription>
          Updates and collaboration between the requester and support team.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {commentsQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 rounded-lg" />
            ))}
          </div>
        ) : commentsQuery.isError ? (
          <ErrorState
            message={getErrorMessage(commentsQuery.error)}
            onRetry={() => commentsQuery.refetch()}
            className="py-6"
          />
        ) : (commentsQuery.data?.length ?? 0) === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No comments yet"
            description="Start the conversation by adding context, troubleshooting notes, or status updates."
            className="py-8"
          />
        ) : (
          <div className="space-y-3">
            {commentsQuery.data?.map((comment) => (
              <div
                key={comment._id}
                className="rounded-lg border border-border bg-muted/25 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                      {getInitials(comment.author?.name)}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {comment.author?.name ?? "Unknown User"}
                    </span>
                    {comment.author?.role ? <RoleBadge role={comment.author.role} /> : null}
                  </div>
                  <time
                    dateTime={comment.createdAt}
                    className="text-xs text-muted-foreground tabular-nums"
                  >
                    {formatDateTime(comment.createdAt)}
                  </time>
                </div>
                <p className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">
                  {comment.message}
                </p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <label htmlFor="comment-message" className="text-sm font-medium text-foreground">
              Add a comment
            </label>
            <span className="text-xs tabular-nums text-muted-foreground">
              {messageValue.length}/2000
            </span>
          </div>
          <Textarea
            id="comment-message"
            rows={3}
            maxLength={2000}
            placeholder="Write an update or question..."
            aria-invalid={Boolean(errors.message)}
            {...register("message")}
          />
          {errors.message ? (
            <p className="text-xs text-destructive">{errors.message.message}</p>
          ) : null}
          <div className="flex justify-end">
            <Button type="submit" size="sm" isLoading={addCommentMutation.isPending}>
              <Send className="h-3.5 w-3.5" />
              Post Comment
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
