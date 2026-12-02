const fmt = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 0 });
export const formatLKR = (n: number) => `Rs. ${fmt.format(n)}`;
