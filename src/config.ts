/**
 * wagmi configuration
 * Built with Arc Studio — https://studio.arc.io
 */

import { http, createConfig } from 'wagmi'
import { mainnet } from 'wagmi/chains'
import { arcTestnet } from 'viem/chains'
import { injected, walletConnect } from 'wagmi/connectors'
import { registerChain } from './tracing'
import { requireChain } from './onchain-facts'

const arcRpcUrl = requireChain(arcTestnet.id).rpcUrls[0]

// Pre-register chain RPC URLs so trace events show correct chain names immediately
registerChain(arcTestnet.id, arcRpcUrl)

// A real WalletConnect Cloud project id is required for WalletConnect.
// Without one, only browser-injected wallets are offered.
export const walletConnectProjectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined

export const walletConnectEnabled = Boolean(walletConnectProjectId && walletConnectProjectId.trim())

export const config = createConfig({
  chains: [arcTestnet, mainnet], // mainnet needed for ENS resolution
  connectors: [
    injected(),
    ...(walletConnectEnabled
      ? [
          walletConnect({
            projectId: walletConnectProjectId!.trim(),
            showQrModal: false,
            metadata: {
              name: 'Nexora Pay',
              description: 'Send and receive USDC on Arc Testnet',
              url: window.location.origin,
              icons: [],
            },
          }),
        ]
      : []),
  ],
  transports: {
    [arcTestnet.id]: http(arcRpcUrl),
    [mainnet.id]: http(), // ENS resolution uses mainnet
  },
})
