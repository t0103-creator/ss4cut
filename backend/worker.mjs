const encoder = new TextEncoder()
const driveApi = 'https://www.googleapis.com/drive/v3/files'
const tokenEndpoint = 'https://oauth2.googleapis.com/token'
const fileIdPattern = /^[A-Za-z0-9_-]{8,160}$/
const folderMime = 'application/vnd.google-apps.folder'
const maxJpeg = 4_000_000
let googleToken
const databaseSetups = new WeakMap()

function prepareDatabase(db) {
 if (!db) throw new RequestError(503, 'Cloudflare에서 D1 데이터베이스를 DB 이름으로 연결해 주세요.')
 let setup = databaseSetups.get(db)
 if (!setup) {
  setup = db.batch([
   db.prepare(`CREATE TABLE IF NOT EXISTS booth_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1), caption TEXT NOT NULL,
    delay INTEGER NOT NULL CHECK (delay IN (3, 5, 10))
   )`),
   db.prepare("INSERT OR IGNORE INTO booth_settings VALUES (1, 'ss4cut', 3)"),
   db.prepare('CREATE TABLE IF NOT EXISTS layout_settings (id INTEGER PRIMARY KEY CHECK (id = 1), allow_landscape INTEGER NOT NULL CHECK (allow_landscape IN (0, 1)))'),
   db.prepare('CREATE TABLE IF NOT EXISTS capture_settings (name TEXT PRIMARY KEY, enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)))'),
   db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, role TEXT NOT NULL CHECK (role IN ('admin', 'kiosk')),
    expires INTEGER NOT NULL
   )`),
   db.prepare(`CREATE TABLE IF NOT EXISTS limits (
    key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL
   )`),
   db.prepare('CREATE TABLE IF NOT EXISTS mail_settings (id INTEGER PRIMARY KEY CHECK (id = 1), sender TEXT NOT NULL)'),
   db.prepare('CREATE TABLE IF NOT EXISTS drive_settings (id INTEGER PRIMARY KEY CHECK (id = 1), folder_id TEXT NOT NULL, folder_name TEXT NOT NULL)'),
  ]).catch(error => { databaseSetups.delete(db); throw error })
  databaseSetups.set(db, setup)
 }
 return setup
}

class RequestError extends Error {
 constructor(status, message) { super(message); this.status = status }
}

function json(data, status = 200) {
 return Response.json(data, { status })
}

function base64(bytes) {
 let string = ''
 for (let i = 0; i < bytes.length; i += 8192) string += String.fromCharCode(...bytes.subarray(i, i + 8192))
 return btoa(string)
}

function url64(bytes) { return base64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const hash = async value => url64(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))))
const now = () => Math.floor(Date.now() / 1000)

async function readJson(request, limit) {
 const stream = request.body?.getReader()
 if (!stream || Number(request.headers.get('content-length')) > limit) throw new RequestError(413, '전송할 데이터가 너무 커요.')
 const decoder = new TextDecoder()
 let text = '', size = 0
 try {
  while (true) {
   const { done, value } = await stream.read()
   if (done) break
   size += value.byteLength
   if (size > limit) { await stream.cancel(); throw new RequestError(413, '전송할 데이터가 너무 커요.') }
   text += decoder.decode(value, { stream: true })
  }
  const data = JSON.parse(text + decoder.decode())
  if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error()
  return data
 } catch (error) {
  if (error instanceof RequestError) throw error
  throw new RequestError(400, '요청 형식을 확인해 주세요.')
 } finally { stream.releaseLock() }
}

async function requireSession(request, env, role) {
 const token = request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]
 const message = role === 'admin' ? '관리자로 다시 로그인해 주세요.' : '관리자가 이 탭에서 이메일 발송을 시작해야 해요.'
 if (!token) throw new RequestError(401, message)
 const digest = await hash(token)
 const found = await env.DB.prepare('SELECT token_hash FROM sessions WHERE token_hash=? AND role=? AND expires>?')
  .bind(digest, role, now()).first()
 if (!found) throw new RequestError(401, message)
 return digest
}

async function prepareSession(env, role, duration) {
 const token = url64(crypto.getRandomValues(new Uint8Array(32)))
 const insert = env.DB.prepare('INSERT INTO sessions VALUES (?,?,?)').bind(await hash(token), role, now() + duration)
 return { token, insert }
}

async function newSession(env, role, duration) {
 const { token, insert } = await prepareSession(env, role, duration)
 if (role === 'kiosk') await env.DB.batch([env.DB.prepare("DELETE FROM sessions WHERE role='kiosk'"), insert])
 else await insert.run()
 return token
}

async function takeLimit(env, key, windowSeconds, maximum) {
 const bucket = Math.floor(now() / windowSeconds)
 const count = await env.DB.prepare(
  'INSERT INTO limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<? RETURNING count'
 ).bind(key + ':' + bucket, (bucket + 1) * windowSeconds, maximum).first()
 if (!count) throw new RequestError(429, '요청 한도에 도달했어요. 잠시 뒤 다시 시도해 주세요.')
}

async function settings(env) {
 const row = await env.DB.prepare(`SELECT caption,delay,allow_landscape,tryout.enabled AS tryout,upload.enabled AS upload
  FROM booth_settings LEFT JOIN layout_settings USING (id)
  LEFT JOIN capture_settings AS tryout ON tryout.name='tryout'
  LEFT JOIN capture_settings AS upload ON upload.name='upload' WHERE id=1`).first()
 return {
  caption: row.caption, delay: row.delay, allowLandscape: row.allow_landscape === 1,
  allowTryout: row.tryout === 1, allowPhotoUpload: row.upload === 1,
 }
}

const emailAddress = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/

async function mailSender(env) {
 const row = await env.DB.prepare('SELECT sender FROM mail_settings WHERE id=1').first()
 return row ? 'SS4CUT <' + row.sender + '>' : env.MAIL_FROM || ''
}

async function selectedDriveFolder(env) {
 const row = await env.DB.prepare('SELECT folder_id AS id,folder_name AS name FROM drive_settings WHERE id=1').first()
 if (row) return row
 return fileIdPattern.test(env.DRIVE_FOLDER_ID || '') ? { id: env.DRIVE_FOLDER_ID, name: '' } : null
}

function driveAccount(env) {
 try {
  const account = JSON.parse(env.DRIVE_SERVICE_ACCOUNT_JSON || '{}')
  if (typeof account.client_email === 'string' && typeof account.private_key === 'string') return account
 } catch {
  // Return an actionable setup error without exposing the credential.
 }
 return null
}

async function login(request, env) {
 if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 16) throw new RequestError(503, '관리자 비밀번호를 서버에 설정해 주세요.')
 await takeLimit(env, 'login:' + (request.headers.get('cf-connecting-ip') || 'local'), 900, 8)
 const { password } = await readJson(request, 1024)
 if (typeof password !== 'string' || password.length > 128) throw new RequestError(401, '비밀번호를 확인해 주세요.')
 const a = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(password)))
 const b = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(env.ADMIN_PASSWORD)))
 let mismatch = 0
 for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ b[i]
 if (mismatch) throw new RequestError(401, '비밀번호를 확인해 주세요.')
 await env.DB.batch([
  env.DB.prepare('DELETE FROM sessions WHERE expires<=?').bind(now()),
  env.DB.prepare('DELETE FROM limits WHERE expires<=?').bind(now()),
 ])
 const emailActive = await env.DB.prepare("SELECT 1 AS active FROM sessions WHERE role='kiosk' AND expires>? LIMIT 1").bind(now()).first()
 const from = await mailSender(env)
 return json({
  token: await newSession(env, 'admin', 1800), settings: await settings(env), emailActive: Boolean(emailActive),
  mail: { providerReady: Boolean(env.RESEND_API_KEY), sender: from.match(/<([^<>]+)>$/)?.[1] || from },
  drive: { account: driveAccount(env)?.client_email || '', folder: await selectedDriveFolder(env) },
 })
}

async function googleAccess(env) {
 const account = driveAccount(env)
 if (!account) {
  throw new RequestError(503, 'Cloudflare Worker의 Drive 서비스 계정 설정을 확인해 주세요.')
 }
 if (googleToken?.email === account.client_email && googleToken.expires > now() + 60) return googleToken.value
 const pem = account.private_key.replace(/-----[^-]+-----|\s/g, '')
 const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)),
  { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
 const header = url64(encoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })))
 const payload = url64(encoder.encode(JSON.stringify({
  iss: account.client_email, aud: tokenEndpoint, iat: now(), exp: now() + 3600,
  scope: 'https://www.googleapis.com/auth/drive.readonly',
 })))
 const input = header + '.' + payload
 const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(input))
 const response = await fetch(tokenEndpoint, {
  method: 'POST', body: new URLSearchParams({
   grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
   assertion: input + '.' + url64(new Uint8Array(signature)),
  }),
 })
 if (!response.ok) throw new RequestError(502, 'Google Drive 서비스 계정 연결을 확인해 주세요.')
 const token = await response.json()
 googleToken = { email: account.client_email, expires: now() + token.expires_in, value: token.access_token }
 return googleToken.value
}

async function driveFetch(env, path, parameters) {
 const query = new URLSearchParams(parameters)
 const reply = await fetch(driveApi + path + '?' + query, {
  headers: { Authorization: 'Bearer ' + await googleAccess(env) },
 })
 if (!reply.ok) throw new RequestError(reply.status === 404 ? 404 : 502, 'Drive 폴더 공유와 PNG 파일을 확인해 주세요.')
 return reply
}

async function listDriveFiles(env, query, fields) {
 const files = []
 let pageToken = ''
 // Bound the work per request to 500 entries.
 for (let page = 0; page < 5; page++) {
  const data = await (await driveFetch(env, '', {
   q: query, fields: 'nextPageToken,files(' + fields + ')',
   pageSize: '100', orderBy: 'name_natural', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true',
   ...(pageToken ? { pageToken } : {}),
  })).json()
  files.push(...(data.files || []))
  pageToken = data.nextPageToken
  if (!pageToken) break
 }
 return files
}

async function catalog(env) {
 const folder = await selectedDriveFolder(env)
 if (!folder) throw new RequestError(503, '관리자에서 Google Drive 프레임 폴더를 선택해 주세요.')
 const files = await listDriveFiles(env, "'" + folder.id + "' in parents and trashed=false and mimeType='image/png'",
  'id,name,hasThumbnail,imageMediaMetadata(width,height)')
 return json({ files: files.map(file => ({
  id: file.id, name: file.name, thumbnail: file.hasThumbnail,
  width: file.imageMediaMetadata?.width, height: file.imageMediaMetadata?.height,
 })) })
}

async function validateDriveFolder(env, id) {
 if (typeof id !== 'string' || !fileIdPattern.test(id)) throw new RequestError(400, 'Google Drive 폴더 링크나 ID를 확인해 주세요.')
 const folder = await (await driveFetch(env, '/' + id, {
  fields: 'id,name,mimeType,trashed,capabilities(canListChildren)', supportsAllDrives: 'true',
 })).json()
 if (folder.mimeType !== folderMime || folder.trashed || !folder.capabilities?.canListChildren) {
  throw new RequestError(400, '서비스 계정에 뷰어로 공유된 Drive 폴더를 선택해 주세요.')
 }
 return folder
}

async function frame(env, id, thumbnail = false) {
 if (!fileIdPattern.test(id)) throw new RequestError(404, '프레임을 찾을 수 없어요.')
 const folder = await selectedDriveFolder(env)
 if (!folder) throw new RequestError(404, '프레임을 찾을 수 없어요.')
 const meta = await (await driveFetch(env, '/' + id, {
  fields: thumbnail ? 'parents,mimeType,trashed,thumbnailLink' : 'parents,mimeType,trashed,size', supportsAllDrives: 'true',
 })).json()
 if (meta.trashed || meta.mimeType !== 'image/png' || !meta.parents?.includes(folder.id)) {
  throw new RequestError(404, '프레임을 찾을 수 없어요.')
 }
 if (thumbnail) {
  const missing = () => new RequestError(404, '프레임 미리보기가 없어요.')
  if (!meta.thumbnailLink) throw missing()
  const url = new URL(meta.thumbnailLink)
  if (url.protocol !== 'https:' || url.username || url.password ||
   !/^(?:[a-z0-9-]+\.)+googleusercontent\.com$/i.test(url.hostname)) throw missing()
  const reply = await fetch(url, {
   headers: { Authorization: 'Bearer ' + await googleAccess(env) }, redirect: 'error',
  })
  const type = reply.headers.get('content-type')
  if (!reply.ok || !/^image\/(jpeg|png|webp)$/i.test(type || '')) throw missing()
  return new Response(reply.body, { headers: { 'Content-Type': type } })
 }
 if (Number(meta.size) > 12_000_000) throw new RequestError(413, '프레임은 12MB 이하 PNG를 사용해 주세요.')
 const result = await driveFetch(env, '/' + id, { alt: 'media', supportsAllDrives: 'true' })
 return new Response(result.body, { headers: { 'Content-Type': 'image/png' } })
}

async function emailPhoto(request, env) {
 const session = await requireSession(request, env, 'kiosk')
 const sender=await mailSender(env)
 if (!env.RESEND_API_KEY || !sender) throw new RequestError(503, '관리자 화면에서 발신 이메일 상태를 확인해 주세요.')
 const { to, jpg, requestId } = await readJson(request, Math.ceil(maxJpeg * 4 / 3) + 1024)
 const recipient = typeof to === 'string' ? to.trim() : ''
 if (recipient.length > 254 || !emailAddress.test(recipient) ||
  typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/.test(requestId) ||
  typeof jpg !== 'string' || !jpg.startsWith('/9j/') || jpg.length > Math.ceil(maxJpeg * 4 / 3) ||
  jpg.length % 4 !== 0 || !/^[A-Za-z0-9+/]+=*$/.test(jpg)) {
  throw new RequestError(400, '받는 이메일 주소와 사진 파일을 확인해 주세요.')
 }
 await takeLimit(env, 'mail:session:' + session, 60, 6)
 await takeLimit(env, 'mail:recipient:' + await hash(recipient.toLowerCase()), 3600, 5)
 await takeLimit(env, 'mail:total', 86400, 150)
 const result = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: {
   Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json',
   'Idempotency-Key': 'ss4cut/' + session + '/' + requestId,
  },
  body: JSON.stringify({
   from: sender, to: [recipient], subject: 'SS4CUT 네 컷 사진',
   text: 'SS4CUT에서 찍은 네 컷 사진을 첨부했습니다.',
   attachments: [{ filename: 'ss4cut.jpg', content: jpg, content_type: 'image/jpeg' }],
  }),
 })
 if (!result.ok) throw new RequestError(502, '메일 서비스에서 발송을 접수하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
 return json({ accepted: true })
}

async function route(request, env) {
 const path = new URL(request.url).pathname
 const action = request.method + ' ' + path
 switch (action) {
  case 'GET /connection': return json({ app: 'SS4CUT' })
  case 'GET /settings': return json(await settings(env))
  case 'GET /frames': return catalog(env)
  case 'POST /email': return emailPhoto(request, env)
  case 'POST /admin/login': return login(request, env)
  case 'GET /admin/drive-folders': {
   await requireSession(request, env, 'admin')
   const folders = await listDriveFiles(env, "trashed=false and mimeType='" + folderMime + "'", 'id,name,capabilities(canListChildren)')
   return json({ folders: folders.filter(folder => fileIdPattern.test(folder.id) && folder.capabilities?.canListChildren)
    .map(({ id, name }) => ({ id, name })) })
  }
  case 'POST /admin/logout': {
   const token = await requireSession(request, env, 'admin')
   await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(token).run()
   return json({ ok: true })
  }
  case 'PUT /admin/settings': {
   await requireSession(request, env, 'admin')
   const { caption, delay, allowLandscape, allowTryout, allowPhotoUpload, startEmail = false, sender, driveFolderId } = await readJson(request, 1024)
   if (typeof caption !== 'string' || !caption.trim() || caption.trim().length > 20 || ![3, 5, 10].includes(delay) ||
    typeof startEmail !== 'boolean' || [allowLandscape, allowTryout, allowPhotoUpload].some(value => value !== undefined && typeof value !== 'boolean')) {
    throw new RequestError(400, '문구, 촬영 간격, 기능 허용 설정을 확인해 주세요.')
   }
   if (sender !== undefined && (typeof sender !== 'string' || sender.length > 254 || !emailAddress.test(sender))) {
    throw new RequestError(400, '인증한 발신 이메일 주소를 입력해 주세요.')
   }
   const update = env.DB.prepare('UPDATE booth_settings SET caption=?,delay=? WHERE id=1').bind(caption.trim(), delay)
   const updates=[update]
   if (allowLandscape !== undefined) {
    updates.push(env.DB.prepare('INSERT INTO layout_settings VALUES(1,?) ON CONFLICT(id) DO UPDATE SET allow_landscape=excluded.allow_landscape')
     .bind(Number(allowLandscape)))
   }
   for (const [name,value] of [['tryout',allowTryout],['upload',allowPhotoUpload]]) {
    if (value === undefined) continue
    updates.push(env.DB.prepare('INSERT INTO capture_settings VALUES(?,?) ON CONFLICT(name) DO UPDATE SET enabled=excluded.enabled')
     .bind(name,Number(value)))
   }
   if(sender)updates.push(env.DB.prepare('INSERT INTO mail_settings VALUES(1,?) ON CONFLICT(id) DO UPDATE SET sender=excluded.sender').bind(sender))
   if (driveFolderId !== undefined) {
    const folder = await validateDriveFolder(env, driveFolderId)
    updates.push(env.DB.prepare('INSERT INTO drive_settings VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET folder_id=excluded.folder_id,folder_name=excluded.folder_name')
     .bind(folder.id,folder.name))
   }
   if (startEmail) {
    if (!env.RESEND_API_KEY || !(sender || await mailSender(env))) throw new RequestError(503, 'Resend 설정과 발신 이메일을 확인해 주세요.')
    const { token, insert } = await prepareSession(env, 'kiosk', 28800)
    await env.DB.batch([...updates, env.DB.prepare("DELETE FROM sessions WHERE role='kiosk'"), insert])
    return json({ ok: true, kioskToken: token })
   }
   await env.DB.batch(updates)
   return json({ ok: true })
  }
  case 'POST /admin/kiosk':
  case 'DELETE /admin/kiosk': {
   await requireSession(request, env, 'admin')
   if (action.startsWith('POST')) {
    if (!env.RESEND_API_KEY || !await mailSender(env)) throw new RequestError(503, '이메일 발신 설정을 먼저 등록해 주세요.')
    return json({ token: await newSession(env, 'kiosk', 28800) })
   }
   await env.DB.prepare("DELETE FROM sessions WHERE role='kiosk'").run()
   return json({ ok: true })
  }
  default:
   if(request.method==='GET'&&path.startsWith('/frames/')){
    const [id,part,...extra]=path.slice(8).split('/')
    if(!extra.length&&(!part||part==='thumbnail'))return frame(env,id,part==='thumbnail')
   }
   throw new RequestError(404, '요청한 기능을 찾을 수 없어요.')
 }
}

export default {
 async fetch(request, env) {
  const origin = request.headers.get('origin')
  if (!env.SITE_ORIGIN || (origin && origin !== env.SITE_ORIGIN)) return json({ error: '허용되지 않은 주소입니다.' }, 403)
  const headers = {
   'Access-Control-Allow-Origin': env.SITE_ORIGIN,
   'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
   'Access-Control-Allow-Headers': 'Content-Type, Authorization',
   'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
  }
  let response
  try {
   if (request.method === 'OPTIONS') response = new Response(null, { status: 204 })
   else {
    await prepareDatabase(env.DB)
    response = await route(request, env)
   }
  }
  catch (error) {
   response = error instanceof RequestError ? json({ error: error.message }, error.status)
    : json({ error: '서버 설정을 확인해 주세요.' }, 500)
  }
  const final = new Response(response.body, response)
  for (const [name, value] of Object.entries(headers)) final.headers.set(name, value)
  return final
 },
}
