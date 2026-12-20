const kioskTokenKey = 'ss4cut.email.kiosk'
const localBoothKey = 'ss4cut.booth:' + new URL('./', location.href).pathname
const localServiceKey = localBoothKey + ':server'
const serviceUrl = (() => {
 const configured = typeof window.SS4CUT_API === 'string' ? window.SS4CUT_API.trim().replace(/\/+$/, '') : ''
 if (configured) return configured
 try { return localStorage.getItem(localServiceKey) || '' }
 catch { return '' }
})()

function readLocalBooth() {
 const value = localStorage.getItem(localBoothKey)
 return value ? JSON.parse(value) : null
}

async function serviceRequest(path, { method = 'GET', data, token, timeout = 25000 } = {}) {
 if (!serviceUrl) throw new Error('서버 주소를 설정하지 않았어요.')
 const headers = {}
 if (data !== undefined) headers['Content-Type'] = 'application/json'
 if (token) headers.Authorization = 'Bearer ' + token
 const response = await fetch(serviceUrl + path, {
  method, headers, body: data === undefined ? undefined : JSON.stringify(data),
  cache: 'no-store', signal: AbortSignal.timeout(timeout),
 })
 if (!response.ok) {
  const { error } = await response.json().catch(() => ({}))
  throw new Error(error || '서버에 연결할 수 없어요.')
 }
 return response
}

const readService = async (path, options) => (await serviceRequest(path, options)).json()
