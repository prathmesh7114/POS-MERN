const getStorageKey = (tableSlug) => `table-order-tracking:${tableSlug}`;

export const getTrackedOrder = (tableSlug) => {
  try {
    const rawValue = localStorage.getItem(getStorageKey(tableSlug));
    return rawValue ? JSON.parse(rawValue) : null;
  } catch (error) {
    return null;
  }
};

export const setTrackedOrder = (tableSlug, order) => {
  try {
    localStorage.setItem(getStorageKey(tableSlug), JSON.stringify(order));
  } catch (error) {
    // ignore storage errors in private mode / quota issues
  }
};

export const clearTrackedOrder = (tableSlug) => {
  try {
    localStorage.removeItem(getStorageKey(tableSlug));
  } catch (error) {
    // ignore storage errors
  }
};
