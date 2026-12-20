const admin = id => document.getElementById(id)
let adminToken = ''
let localProfile = null
let unlockedPinHash = ''

function revealControls(open) {
 admin('login').hidden = open
 admin('controls').hidden = !open
}

function fillSettings(settings) {
 admin('caption').value = settings.caption
 admin('delay').value = settings.delay
}

function showLocalAdmin() {
 localProfile = readLocalBooth()
 const first = !localProfile
 admin('localHelp').hidden = false
 admin('localHelp').textContent = first
  ? '처음 한 번 PIN과 부스 설정을 저장하세요. 이 브라우저에만 적용됩니다.'
  : '이 브라우저의 부스 설정입니다.'
 admin('loginLabel').textContent = '관리자 PIN'
 admin('adminPassword').inputMode = 'numeric'
 admin('adminPassword').maxLength = 12
 admin('pinSetup').hidden = !first
 admin('newPin').required = admin('confirmPin').required = first
 admin('mailOption').hidden = true
 admin('logout').hidden = first
 revealControls(first)
 if (first) {
  fillSettings({caption:'ss4cut',delay:3})
  admin('newPin').focus()
 }
}

async function derivePinHash(pin,salt) {
 const key = await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits'])
 const result = await crypto.subtle.deriveBits({
  name:'PBKDF2',hash:'SHA-256',iterations:600000,
  salt:Uint8Array.from(atob(salt),character=>character.charCodeAt(0)),
 },key,256)
 return btoa(String.fromCharCode(...new Uint8Array(result)))
}

async function unlockLocal(pin) {
 const profile = readLocalBooth()
 if (!profile) { showLocalAdmin(); return }
 if (profile.lockUntil > Date.now()) throw new Error('잠시 뒤 다시 시도해 주세요.')
 const valid = /^[0-9]{6,12}$/.test(pin) && await derivePinHash(pin,profile.salt) === profile.pinHash
 const latest = readLocalBooth()
 if (!latest || latest.pinHash !== profile.pinHash) throw new Error('관리자 화면을 다시 열어 주세요.')
 if (!valid) {
  latest.failed = (latest.lockUntil ? 0 : latest.failed || 0) + 1
  latest.lockUntil = latest.failed >= 5 ? Date.now() + 60000 : 0
  localStorage.setItem(localBoothKey,JSON.stringify(latest))
  throw new Error(latest.lockUntil ? 'PIN을 여러 번 잘못 입력했어요. 1분 뒤 다시 시도해 주세요.' : '관리자 PIN을 확인해 주세요.')
 }
 localStorage.setItem(localBoothKey,JSON.stringify({...latest,failed:0,lockUntil:0}))
 unlockedPinHash = latest.pinHash
 fillSettings(latest.settings)
 revealControls(true)
 admin('caption').focus()
}

async function saveLocal(settings) {
 if (!settings.caption || settings.caption.length > 20 || ![3,5,10].includes(settings.delay)) {
  throw new Error('문구와 촬영 간격을 확인해 주세요.')
 }
 const profile = readLocalBooth()
 if (profile) {
  if (profile.pinHash !== unlockedPinHash) {
   showLocalAdmin()
   throw new Error('관리자 PIN을 입력해 주세요.')
  }
  localStorage.setItem(localBoothKey,JSON.stringify({...profile,settings}))
  return
 }
 if (localProfile) throw new Error('관리자 화면을 다시 열어 주세요.')
 const pin = admin('newPin').value
 if (!/^[0-9]{6,12}$/.test(pin)) throw new Error('PIN은 숫자 6~12자리로 입력해 주세요.')
 if (pin !== admin('confirmPin').value) throw new Error('두 PIN이 서로 달라요.')
 const salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
 const pinHash = await derivePinHash(pin,salt)
 if (readLocalBooth()) { showLocalAdmin(); throw new Error('이 브라우저에 등록된 관리자 PIN을 입력해 주세요.') }
 localStorage.setItem(localBoothKey,JSON.stringify({salt,pinHash,settings}))
}

async function runAdmin(button, action) {
 button.disabled = true
 admin('adminMessage').textContent = ''
 try { await action() }
 catch (error) { admin('adminMessage').textContent = error.message }
 finally { button.disabled = false }
}

admin('login').onsubmit = event => {
 event.preventDefault()
 runAdmin(event.submitter, async () => {
  const input = admin('adminPassword')
  const password = input.value
  input.value = ''
  if (!serviceUrl) return unlockLocal(password)
  const result = await readService('/admin/login', { method: 'POST', data: { password } })
  adminToken = result.token
  fillSettings(result.settings)
  admin('enableMail').checked = false
  admin('disableMail').hidden = !result.emailActive
  revealControls(true)
  admin('caption').focus()
 })
}

admin('boothSettings').onsubmit = event => {
 event.preventDefault()
 runAdmin(event.submitter, async () => {
  const settings = {
   caption: admin('caption').value.trim(),
   delay: Number(admin('delay').value),
  }
  if (!serviceUrl) await saveLocal(settings)
  else {
   const data = {...settings,startEmail:admin('enableMail').checked}
   const { kioskToken } = await readService('/admin/settings', { method: 'PUT', token: adminToken, data })
   if (kioskToken) sessionStorage.setItem(kioskTokenKey, kioskToken)
  }
  location.assign('./')
 })
}

admin('disableMail').onclick = event => runAdmin(event.currentTarget, async () => {
 await readService('/admin/kiosk', { method: 'DELETE', token: adminToken })
 sessionStorage.removeItem(kioskTokenKey)
 admin('disableMail').hidden = true
 admin('adminMessage').textContent = '이메일 발송을 종료했습니다.'
})

admin('logout').onclick = event => runAdmin(event.currentTarget, async () => {
 if (!serviceUrl) {
  unlockedPinHash = ''
  revealControls(false)
  admin('adminPassword').focus()
  return
 }
 try { await readService('/admin/logout', { method: 'POST', token: adminToken }) }
 finally { adminToken = ''; revealControls(false) }
})

window.addEventListener('pagehide', () => {
 adminToken = ''
 unlockedPinHash = ''
 admin('login').reset()
 admin('boothSettings').reset()
 revealControls(false)
})

function initializeLocalAdmin() {
 try {
  if (!crypto.subtle) throw new Error()
  showLocalAdmin()
 } catch {
  admin('login').querySelector('button').disabled = true
  revealControls(false)
  admin('adminMessage').textContent = '브라우저 저장을 허용하고 GitHub Pages의 HTTPS 주소에서 다시 열어 주세요.'
 }
}
if (!serviceUrl) initializeLocalAdmin()
window.addEventListener('pageshow',event=>{
 if(event.persisted&&!serviceUrl)initializeLocalAdmin()
})
