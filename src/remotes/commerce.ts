import type { ForgeImperativeRemote } from "../shell/bridge";

const COMMERCE_ENTRY = "/mf/commerce/entry.js";

export function loadCommerceRemote(attempt = 0): Promise<ForgeImperativeRemote> {
  const url =
    attempt > 0 ? `${COMMERCE_ENTRY}?retry=${attempt}` : COMMERCE_ENTRY;
  return import(/* @vite-ignore */ url) as Promise<ForgeImperativeRemote>;
}
