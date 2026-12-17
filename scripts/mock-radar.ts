/**
 * A local stand-in for the Radar API, for checking the layout without a token:
 *   npx tsx scripts/mock-radar.ts &   then
 *   RADAR_API_BASE=http://127.0.0.1:4545/client/v4/radar CLOUDFLARE_RADAR_TOKEN=mock npm run dev
 * It serves the same fixtures as the tests. Never deployed.
 */
import { createServer } from 'node:http'
import { mockHandlers } from '../tests/mock-handlers'

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const key = Object.keys(mockHandlers).find((k) => url.pathname.endsWith(k))
  res.setHeader('content-type', 'application/json')
  if (!key) {
    res.statusCode = 404
    res.end(JSON.stringify({ success: false, errors: [{ message: 'not found' }] }))
    return
  }
  const result = mockHandlers[key]!(url) as { _total?: number }
  res.end(JSON.stringify({ success: true, result, result_info: { total_count: result._total } }))
}).listen(4545, '127.0.0.1', () => console.log('mock Radar on http://127.0.0.1:4545'))
