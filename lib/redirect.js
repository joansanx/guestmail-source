// A route handler's redirect, sent with the Location as given. Pass a path, never a URL built from request.url:
// behind a proxy that names the address the server listens on (https://localhost:3100), not the host the visitor
// used, and the browser would be sent there. A path keeps the visitor's host, whichever domain the link was opened
// on. A full URL to another host is fine too.
export function redirectTo(location, status = 307, headers = {}) {
	return new Response(null, { status, headers: { ...headers, Location: location } });
}
