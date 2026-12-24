// GitHub and model responses are untrusted. Never include payloads, request
// headers or transport exception messages (which may echo a key) in errors.
export async function request(
  service: string,
  url: string,
  options: RequestInit & { truncateAt?: number; optional?: boolean }
): Promise<string> {
  const { truncateAt, optional, signal, ...init } = options
  const timeout = AbortSignal.timeout(init.method === 'POST' ? 120_000 : 20_000)
  const limit = truncateAt ?? 1024 * 1024

  function networkError() {
    if (signal?.aborted) return new Error('Generation cancelled.')
    if (timeout.aborted)
      return new Error(`${service} timed out. Please try again.`)
    return new Error(
      `Could not reach ${service}. Check your connection and try again.`
    )
  }

  const github = service === 'GitHub' && !init.method
  const send = (target: string) =>
    fetch(target, {
      ...init,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: github ? 'manual' : 'error',
      cache: 'no-store'
    }).catch(() => {
      throw networkError()
    })

  let response = await send(url)
  // A moved repository points to the same resource under its numeric ID or
  // new owner/name. Browsers hide Location on manual redirects.
  if (github) {
    const suffix = url.split('/').slice(6).join('/')
    for (
      let hops = 0;
      response.type === 'opaqueredirect' ||
      [301, 302, 303, 307, 308].includes(response.status);
      hops++
    ) {
      await response.body?.cancel()
      const location = response.headers.get('location') ?? ''
      const match =
        /^(?:https:\/\/api\.github\.com)?\/(?:repositories\/[1-9]\d*|repos\/[a-z0-9][a-z0-9-]{0,38}\/(?!\.+(?:\/|$))[a-z0-9_.-]{1,100})(\/.*)?$/i.exec(
          location
        )
      if (
        hops >= 3 ||
        response.type === 'opaqueredirect' ||
        !match ||
        (match[1] ?? '') !== (suffix ? '/' + suffix : '')
      ) {
        throw new Error(
          'The repository may have moved. Enter its new GitHub URL and try again.'
        )
      }
      response = await send(new URL(location, url).href)
    }
  }

  if (!response.ok || !response.body) {
    await response.body?.cancel()
    if (optional && response.status === 404) return ''
    if (service === 'GitHub' && response.status === 404) {
      throw new Error(
        'Repository not found. Check the URL and make sure it is public.'
      )
    }
    let hint = 'Please try again.'
    if (
      response.status === 429 ||
      (service === 'GitHub' && response.status === 403)
    ) {
      hint = 'The request limit may have been reached. Try again later.'
    } else if (service !== 'GitHub' && response.status < 500) {
      hint = 'Check your API key, model and account access.'
    }
    throw new Error(
      `${service} request failed (HTTP ${response.status}). ${hint}`
    )
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let result = ''
  let remaining = limit
  while (true) {
    const { done, value } = await reader.read().catch(() => {
      throw networkError()
    })
    if (done) return result + decoder.decode()
    if (value.length > remaining) {
      await reader.cancel()
      if (truncateAt)
        return result + decoder.decode(value.subarray(0, remaining))
      throw new Error(
        `${service} returned too much data. Try a smaller repository or response.`
      )
    }
    result += decoder.decode(value, { stream: true })
    remaining -= value.length
  }
}

export function parseJson<T>(source: string, service: string): T {
  try {
    return JSON.parse(source)
  } catch {
    throw new Error(`${service} returned invalid JSON. Please try again.`)
  }
}
