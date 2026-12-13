import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TICKET_CATEGORY_OPTIONS, TICKET_PRIORITY_OPTIONS } from "@/constants";
import { getErrorMessage } from "@/services/api/apiError";
import { createTicketSchema, type CreateTicketFormValues } from "../schemas/ticketSchemas";

export function TicketForm({
  defaultValues,
  showPriority = true,
  submitLabel = "Create Ticket",
  isSubmitting = false,
  serverError,
  onSubmit,
  onCancel,
}: {
  defaultValues?: Partial<CreateTicketFormValues>;
  showPriority?: boolean;
  submitLabel?: string;
  isSubmitting?: boolean;
  serverError?: unknown;
  onSubmit: (values: CreateTicketFormValues) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      description: defaultValues?.description ?? "",
      category: defaultValues?.category ?? "software",
      priority: defaultValues?.priority ?? "medium",
      dueDate: defaultValues?.dueDate ?? "",
    },
  });

  const titleValue = watch("title");
  const descriptionValue = watch("description");

  const handleFormSubmit = async (values: CreateTicketFormValues) => {
    await onSubmit(values);
    if (!defaultValues) {
      reset();
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-5">
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{getErrorMessage(serverError)}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="ticket-title">
            Title <span className="text-destructive">*</span>
          </Label>
          <span className="text-xs tabular-nums text-muted-foreground">
            {titleValue.length}/150
          </span>
        </div>
        <Input
          id="ticket-title"
          maxLength={150}
          placeholder="e.g., VPN disconnects every 10 minutes on macOS"
          aria-invalid={Boolean(errors.title)}
          {...register("title")}
        />
        {errors.title ? <p className="text-xs text-destructive">{errors.title.message}</p> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="ticket-category">
            Category <span className="text-destructive">*</span>
          </Label>
          <Controller
            name="category"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="ticket-category" aria-label="Category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {TICKET_CATEGORY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.category ? (
            <p className="text-xs text-destructive">{errors.category.message}</p>
          ) : null}
        </div>

        {showPriority ? (
          <div className="space-y-1.5">
            <Label htmlFor="ticket-priority">Priority</Label>
            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="ticket-priority" aria-label="Priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {TICKET_PRIORITY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.priority ? (
              <p className="text-xs text-destructive">{errors.priority.message}</p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="ticket-due-date">Target Due Date (Optional)</Label>
          <Input id="ticket-due-date" type="date" {...register("dueDate")} />
          {errors.dueDate ? (
            <p className="text-xs text-destructive">{errors.dueDate.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="ticket-description">
            Description <span className="text-destructive">*</span>
          </Label>
          <span className="text-xs tabular-nums text-muted-foreground">
            {descriptionValue.length}/5000
          </span>
        </div>
        <Textarea
          id="ticket-description"
          rows={6}
          maxLength={5000}
          placeholder="Describe what happened, steps to reproduce, device/OS details, and impact..."
          aria-invalid={Boolean(errors.description)}
          {...register("description")}
        />
        {errors.description ? (
          <p className="text-xs text-destructive">{errors.description.message}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
