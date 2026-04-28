import { Badge, Tag } from "antd";

export const ORDER_STATUSES = ["new", "accepted", "preparing", "served", "completed"];

export const getNextOrderStatuses = (currentStatus) => {
  const currentIndex = ORDER_STATUSES.indexOf(currentStatus || "completed");
  return ORDER_STATUSES.slice(currentIndex + 1, currentIndex + 3);
};

export const renderOrderStatusBadge = (status, options = {}) => {
  if (status === "new") {
    return (
      <Badge
        status="processing"
        text={options.newLabel || "New Order"}
      />
    );
  }

  if (status === "accepted") {
    return <Tag color="cyan">Accepted</Tag>;
  }

  if (status === "preparing") {
    return <Tag color="orange">Preparing</Tag>;
  }

  if (status === "served") {
    return <Tag color="purple">Served</Tag>;
  }

  if (status === "completed") {
    return <Tag color="green">Completed</Tag>;
  }

  return <Badge status="default" text={status || "Completed"} />;
};
