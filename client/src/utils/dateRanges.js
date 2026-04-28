export const DASHBOARD_RANGES = {
  TODAY: "today",
  WEEK: "week",
  MONTH: "month",
};

const startOfDay = (date) => {
  const nextDate = new Date(date);
  nextDate.setHours(0, 0, 0, 0);
  return nextDate;
};

const endOfDay = (date) => {
  const nextDate = new Date(date);
  nextDate.setHours(23, 59, 59, 999);
  return nextDate;
};

const startOfWeek = (date) => {
  const nextDate = startOfDay(date);
  const day = nextDate.getDay();
  const diff = day === 0 ? 6 : day - 1;
  nextDate.setDate(nextDate.getDate() - diff);
  return nextDate;
};

const startOfMonth = (date) => {
  const nextDate = startOfDay(date);
  nextDate.setDate(1);
  return nextDate;
};

export const getRangeDates = (rangeKey) => {
  const now = new Date();

  if (rangeKey === DASHBOARD_RANGES.WEEK) {
    return {
      start: startOfWeek(now),
      end: endOfDay(now),
    };
  }

  if (rangeKey === DASHBOARD_RANGES.MONTH) {
    return {
      start: startOfMonth(now),
      end: endOfDay(now),
    };
  }

  return {
    start: startOfDay(now),
    end: endOfDay(now),
  };
};

export const filterBillsByRange = (bills = [], rangeKey = DASHBOARD_RANGES.TODAY) => {
  const { start, end } = getRangeDates(rangeKey);

  return bills.filter((bill) => {
    const billDate = new Date(bill.date || bill.createdAt);
    return billDate >= start && billDate <= end;
  });
};

export const getRangeLabel = (rangeKey) => {
  if (rangeKey === DASHBOARD_RANGES.WEEK) {
    return "This Week";
  }

  if (rangeKey === DASHBOARD_RANGES.MONTH) {
    return "This Month";
  }

  return "Today";
};
