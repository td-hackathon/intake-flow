/**
 * IntakeFlow Hub — Standard Site Actions Module (ES Module)
 * Exposes safe browser-native tools mapped in /.well-known/agent-manifest.json.
 */
export const siteActions = {
  website_list_peers: {
    effect: "read",
    async handler(_args, ctx) {
      return {
        ok: true,
        peers: ctx?.manifest?.peer_policy?.allowed_peers || [],
      };
    },
  },
  website_fetch_peer_manifest: {
    effect: "read",
    async handler({ peer_id }, ctx) {
      const peers = ctx?.manifest?.peer_policy?.allowed_peers || [];
      const peer = peers.find((p) => p.id === peer_id);
      if (!peer) {
        return { ok: false, error: `Peer '${peer_id}' is not permitted by allowed_peers policy.` };
      }
      const res = await fetch(peer.manifest_url);
      if (!res.ok) {
        return { ok: false, error: `Failed to fetch manifest (${res.status}).` };
      }
      return { ok: true, peer_id, manifest: await res.json() };
    },
  },
  website_get_receipts: {
    effect: "read",
    async handler() {
      try {
        const raw = localStorage.getItem("intakeflow_oaw_receipts");
        return { ok: true, receipts: raw ? JSON.parse(raw) : [] };
      } catch {
        return { ok: true, receipts: [] };
      }
    },
  },
};

export default siteActions;
