
module.exports = {
  PAYMENT_ADDRESS:
    process.env.PAYMENT_ADDRESS || "0xcb26Aa42d9D271d8D8170Bd82b1a6d628D56a835",
  PAYMENT_AMOUNT: process.env.PAYMENT_AMOUNT || "$0.01",
  PAYMENT_NETWORK: process.env.PAYMENT_NETWORK || "polygon-amoy",
  USDC_ADDRESS:
    process.env.USDC_ADDRESS || "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582",
  FACILITATOR_URL:
    process.env.FACILITATOR_URL || "https://x402.polygon.technology/",
  PORT: process.env.PORT || 3001,
};
