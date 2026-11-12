export const ORDER_QUANTITY_RULES = {
  FIRST_ORDER_MIN_QTY: 50,
  REPEAT_ORDER_MIN_QTY: 100,
} as const;

export const ORDER_MINIMUMS_SUMMARY = `First order minimum ${ORDER_QUANTITY_RULES.FIRST_ORDER_MIN_QTY} units, repeat orders minimum ${ORDER_QUANTITY_RULES.REPEAT_ORDER_MIN_QTY} units`;
