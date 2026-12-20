const gmailClientKey = localBoothKey + ':gmail-client'
const gmailSendScope = 'https://www.googleapis.com/auth/gmail.send'
const googleEmailScope = 'https://www.googleapis.com/auth/userinfo.email'

function gmailClientId() {
 let localId
 try { localId = localStorage.getItem(gmailClientKey) }
 catch { /* The deployment can still supply a client ID. */ }
 return localId || window.PHOTO_BOOTH_DRIVE?.clientId?.trim() || ''
}

function validEmailAddress(value) {
 return value.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i.test(value)
}

function authorizeGmail(clientId, signal) {
 return new Promise((resolve, reject) => {
  function finish(error, token) {
   clearTimeout(timeout)
   signal.removeEventListener('abort', cancel)
   if (error) reject(error)
   else resolve(token)
  }
  const cancel = () => finish(signal.reason)
  const timeout = setTimeout(() => finish(new Error('Google 계정 선택 시간이 지났어요. 다시 시도해 주세요.')), 90000)
  signal.addEventListener('abort', cancel, {once: true})
  const client = google.accounts.oauth2.initTokenClient({
   client_id: clientId,
   scope: gmailSendScope + ' ' + googleEmailScope,
   include_granted_scopes: false,
   callback: response => {
    if (!response.access_token || !google.accounts.oauth2.hasGrantedAllScopes(response, gmailSendScope, googleEmailScope)) {
     finish(new Error('Google 계정의 Gmail 발송과 이메일 주소 권한을 허용해 주세요.'))
     return
    }
    finish(null, response.access_token)
   },
   error_callback: () => finish(new Error('Google 계정 선택이 취소됐거나 팝업이 차단됐어요.')),
  })
  client.requestAccessToken({prompt: 'select_account'})
 })
}

function jpegAttachment(blob) {
 return new Promise((resolve, reject) => {
  if (!blob) { reject(new Error('이메일에 첨부할 사진을 만들 수 없어요.')); return }
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result.split(',')[1])
  reader.onerror = () => reject(new Error('첨부 사진을 읽을 수 없어요.'))
  reader.readAsDataURL(blob)
 })
}

async function sendGmail(access, recipient, attachment, signal) {
 if (!validEmailAddress(recipient)) throw new Error('받는 이메일 주소를 확인해 주세요.')
 const authorization = {Authorization: 'Bearer ' + access}
 const profile = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
  headers: authorization, cache: 'no-store',
  signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
 })
 if (!profile.ok) throw new Error('Google 발신 계정을 확인할 수 없어요. 다시 연결해 주세요.')
 const {email, email_verified: verified} = await profile.json()
 if (!verified || typeof email !== 'string' || !validEmailAddress(email)) {
  throw new Error('확인된 이메일 주소가 있는 Google 계정을 선택해 주세요.')
 }
 const boundary = 'ss4cut-' + crypto.randomUUID()
 const message = [
  'From: ' + email, 'To: ' + recipient, 'Subject: SS4CUT photo',
  'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + boundary + '"',
  '', '--' + boundary, 'Content-Type: text/plain; charset=us-ascii',
  '', 'Your SS4CUT photo is attached.', '--' + boundary, 'Content-Type: image/jpeg',
  'Content-Disposition: attachment; filename="ss4cut.jpg"', 'Content-Transfer-Encoding: base64',
  '', attachment.match(/.{1,76}/g).join('\r\n'), '--' + boundary + '--', '',
 ].join('\r\n')
 const raw = btoa(message).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
 let response
 try {
  signal.throwIfAborted()
  response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
   method: 'POST', headers: {...authorization, 'Content-Type': 'application/json'},
   body: JSON.stringify({raw}), cache: 'no-store',
   signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
  })
 } catch {
  throw new Error('발송 결과를 확인하지 못했어요. 다시 보내기 전에 Gmail의 보낸편지함을 확인해 주세요.')
 }
 if (response.status === 401) throw new Error('Google 연결이 만료됐어요. Gmail 계정으로 다시 연결해 주세요.')
 if (response.status === 403) throw new Error('Gmail 발송이 거부됐어요. 이 계정의 Gmail 사용 권한과 Gmail API 설정을 확인해 주세요.')
 if (response.status === 429) throw new Error('Gmail 발송 한도에 도달했어요. 잠시 뒤에 다시 시도해 주세요.')
 if (!response.ok) throw new Error('Gmail에서 발송 결과를 확인하지 못했어요. 보낸편지함을 확인해 주세요.')
}
