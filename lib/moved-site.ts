function parseSiteUrl(value: string): URL | null {
  // A path alone names no host, but `https:///path` would parse with `path` as the host.
  if (value.startsWith("/")) return null;

  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/** An IPv4 address as a 32-bit number, or null if `value` is not one. */
function parseIpv4(value: string): number | null {
  const parts = value.split(".");
  if (parts.length !== 4 || !parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) return null;

  return parts.reduce((address, part) => address * 256 + Number(part), 0);
}

type HostRule = (hostname: string) => boolean;

/** One entry of the redirect list: an IPv4 address, an IPv4 range (`10.1.0.0/16`) or a host name. */
function parseHostRule(entry: string): HostRule | null {
  const range = /^([\d.]+)\/(\d{1,2})$/.exec(entry);
  if (range) {
    const network = parseIpv4(range[1]);
    const prefixLength = Number(range[2]);
    if (network === null || prefixLength > 32) return null;

    const rangeSize = 2 ** (32 - prefixLength);
    const rangeIndex = Math.floor(network / rangeSize);
    return (hostname) => {
      const address = parseIpv4(hostname);
      return address !== null && Math.floor(address / rangeSize) === rangeIndex;
    };
  }

  // Digits and dots can only mean an IP address, so a mistyped one is not taken for a host name.
  const isValid = /^[\d.]+$/.test(entry) ? parseIpv4(entry) !== null : /^[a-z\d-]+(\.[a-z\d-]+)*$/i.test(entry);
  return isValid ? (hostname) => hostname === entry.toLowerCase() : null;
}

function isListedHost(hostname: string, hostList: string): boolean {
  const entries = hostList.split(",").map((entry) => entry.trim()).filter(Boolean);
  const rules = entries.map((entry) => {
    const rule = parseHostRule(entry);
    if (!rule) {
      console.warn(
        `GLOSSARYAI_WEBAPP_REDIRECT_HOSTS: ignored "${entry}". Use an IP address, a range such as 10.1.0.0/16, ` +
          "or a host name, without http:// or a port.",
      );
    }
    return rule;
  });

  return rules.some((rule) => rule?.(hostname));
}

/**
 * Where to send a visitor who opened the app at an address it has moved away from, such as the server's old IP.
 * The page is kept: `<basePath>/vi/dashboard/` becomes `<newSiteUrl>/vi/dashboard/`.
 *
 * - `redirectHosts`: comma-separated list of the addresses to move visitors away from, matched against the host in
 *   the address bar (see `parseHostRule`). Any other host is left alone. The list is part of the browser code.
 * - `newSiteUrl`: where to send them. It may leave out the scheme (`your-domain/your-path`), which means https.
 *
 * Returns null when there is nothing to do: the host is not listed, it is already the new site's host (so a wide
 * range cannot cause a loop), or either setting is empty. A setting that cannot be read logs a console warning.
 */
export function getMovedSiteUrl(
  current: Pick<Location, "hash" | "hostname" | "pathname" | "search">,
  {newSiteUrl, redirectHosts}: {newSiteUrl: string | undefined; redirectHosts: string | undefined},
  basePath: string,
): string | null {
  if (!newSiteUrl || !redirectHosts || !isListedHost(current.hostname, redirectHosts)) return null;

  const target = parseSiteUrl(newSiteUrl.trim());
  if (!target) {
    console.warn(`GLOSSARYAI_WEBAPP_NEW_SITE_URL is not a web address, so the moved-site notice is off: ${newSiteUrl}`);
    return null;
  }
  if (current.hostname === target.hostname) return null;

  const isUnderBasePath = current.pathname === basePath || current.pathname.startsWith(basePath + "/");
  const page = isUnderBasePath ? current.pathname.slice(basePath.length) : current.pathname;

  return target.origin + target.pathname.replace(/\/+$/, "") + (page || "/") + current.search + current.hash;
}
