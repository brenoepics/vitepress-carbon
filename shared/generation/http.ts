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

  const response = await fetch(url, {
    ...init,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    cache: 'no-store'
  }).catch(() => {
    throw networkError()
  })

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
