import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROUTES } from "@/constants";
import { getErrorMessage } from "@/services/api/apiError";
import { TicketForm } from "../components/TicketForm";
import { useCreateTicketMutation } from "../hooks/useTickets";
import type { CreateTicketFormValues } from "../schemas/ticketSchemas";

export function CreateTicketPage() {
  const navigate = useNavigate();
  const createMutation = useCreateTicketMutation();

  const handleCreate = async (values: CreateTicketFormValues) => {
    try {
      const ticket = await createMutation.mutateAsync({
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        priority: values.priority,
        dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
      });
      toast.success("Support ticket created");
      navigate(`/tickets/${ticket._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to create ticket"));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Create Support Ticket"
        description="Provide clear details so the IT support team can triage and resolve your issue."
        actions={
          <Button asChild variant="outline">
            <Link to={ROUTES.TICKETS}>
              <ArrowLeft className="h-4 w-4" />
              Back to Tickets
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Incident Details</CardTitle>
          <CardDescription>
            Fields marked with * are required. New tickets begin in the Open queue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TicketForm
            showPriority
            submitLabel="Submit Ticket"
            isSubmitting={createMutation.isPending}
            serverError={createMutation.isError ? createMutation.error : undefined}
            onSubmit={handleCreate}
            onCancel={() => navigate(ROUTES.TICKETS)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
