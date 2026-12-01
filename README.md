# Nexora Pay

A simple USDC payment app for Arc Testnet. Connect a wallet, see your live USDC balance, send USDC to any address, and receive it with a QR code. Merchants can create a fixed-amount payment request as a QR code or link, and customers pay it in one review step. Your transaction history comes straight from the chain.

Built with [Arc Studio](https://studio.arc.io)

## Tech stack

- React, TypeScript, Vite, Tailwind CSS
- wagmi, viem, ConnectKit (browser wallets and WalletConnect)
- Arc Testnet (USDC is the gas token)

## Development

Prerequisites: [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Other commands: `bun run check` (lint and typecheck).

### Environment variables

- `VITE_WALLETCONNECT_PROJECT_ID`: project ID from WalletConnect Cloud (cloud.walletconnect.com). Without it, only browser-installed wallets are offered.
