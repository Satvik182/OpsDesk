import Ticket from "../models/Ticket.js";
import asyncHandler from "../utils/asyncHandler.js";

const buildCountMap = (rows, keys) => {
  const result = {};
  for (const key of keys) {
    result[key] = 0;
  }
  for (const row of rows) {
    if (row._id in result) {
      result[row._id] = row.count;
    }
  }
  return result;
};

export const getDashboardStats = asyncHandler(async (req, res) => {
  const matchFilter = {};
  if (req.user.role === "agent") {
    matchFilter.assignedTo = req.user._id;
  } else if (req.user.role === "employee") {
    matchFilter.createdBy = req.user._id;
  }

  const [aggregationResult, recentTickets] = await Promise.all([
    Ticket.aggregate([
      { $match: matchFilter },
      {
        $facet: {
          total: [{ $count: "count" }],
          byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
        },
      },
    ]),
    Ticket.find(matchFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("createdBy", "name email role")
      .populate("assignedTo", "name email role")
      .lean(),
  ]);

  const facet = aggregationResult[0] || { total: [], byStatus: [], byPriority: [] };
  const totalCount = facet.total[0]?.count || 0;
  const ticketsByStatus = buildCountMap(facet.byStatus, ["open", "in-progress", "resolved"]);
  const ticketsByPriority = buildCountMap(facet.byPriority, [
    "low",
    "medium",
    "high",
    "critical",
  ]);

  let stats;

  if (req.user.role === "admin") {
    stats = {
      totalTickets: totalCount,
      openTickets: ticketsByStatus.open,
      inProgressTickets: ticketsByStatus["in-progress"],
      resolvedTickets: ticketsByStatus.resolved,
      criticalTickets: ticketsByPriority.critical,
      ticketsByStatus,
      ticketsByPriority,
      recentTickets,
    };
  } else if (req.user.role === "agent") {
    stats = {
      assignedTickets: totalCount,
      openTickets: ticketsByStatus.open,
      inProgressTickets: ticketsByStatus["in-progress"],
      resolvedTickets: ticketsByStatus.resolved,
      recentTickets,
    };
  } else {
    stats = {
      totalTickets: totalCount,
      openTickets: ticketsByStatus.open,
      inProgressTickets: ticketsByStatus["in-progress"],
      resolvedTickets: ticketsByStatus.resolved,
      recentTickets,
    };
  }

  res.status(200).json({
    success: true,
    message: "Dashboard statistics fetched successfully",
    data: stats,
  });
});
