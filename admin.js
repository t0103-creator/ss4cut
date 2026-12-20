const admin = id => document.getElementById(id)
let adminToken = ''
let localProfile = null
let unlockedPinHash = ''
let savedDriveFolder = ''
let boothFolder

function revealControls(open) {
 admin('login').hidden = open
 admin('controls').hidden = !open
 if(open)showBoothFolder()
}

async function showBoothFolder(){
 const status=admin('boothFolderStatus')
 const supported=boothFolderSupported
 admin('chooseBoothFolder').disabled=!supported
 if(!supported){
  status.textContent='폴더 연결은 PC의 Chrome 또는 Edge에서 지원됩니다.'
  return
 }
 try{
  boothFolder=await readBoothFolder()
  admin('forgetBoothFolder').hidden=!boothFolder
  status.textContent=boothFolder?'연결된 폴더 · '+boothFolder.name:'Google Drive가 파일 탐색기에 보이면 그 안의 프레임 폴더를 선택하세요.'
 }catch{
  status.textContent='브라우저에서 폴더 연결을 읽을 수 없어요.'
 }
}

admin('chooseBoothFolder').onclick=event=>runAdmin(event.currentTarget,async()=>{
 if(admin('controls').hidden)return
 let handle
 try{
  const options={id:'ss4cut-frames',mode:'read'}
  if(boothFolder)options.startIn=boothFolder
  handle=await window.showDirectoryPicker(options)
 }catch(error){
  if(error.name==='AbortError')return
  throw error
 }
 await rememberBoothFolder(handle)
 await showBoothFolder()
})

admin('forgetBoothFolder').onclick=event=>runAdmin(event.currentTarget,async()=>{
 if(admin('controls').hidden)return
 await rememberBoothFolder(null)
 await showBoothFolder()
})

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
 admin('mailSettings').hidden = true
 admin('driveSettings').hidden = true
 admin('serverSetup').hidden = false
 admin('logout').hidden = first
 revealControls(first)
 if (first) {
  fillSettings({caption:'ss4cut',delay:3})
  admin('newPin').focus()
 }
}

function setDriveFolderControls(drive) {
 const account=drive?.account
 const folder=drive?.folder
 savedDriveFolder=folder?.id||''
 const select=admin('driveFolder')
 select.replaceChildren(new Option('폴더 선택',''))
 if(folder)select.add(new Option(folder.name||'현재 연결된 폴더',folder.id,true,true))
 admin('driveFolderLink').value=''
 admin('driveSettings').hidden=false
 admin('driveFolder').disabled=admin('driveFolderLink').disabled=admin('refreshFolders').disabled=!account
 admin('driveAccess').textContent=!drive
  ? '폴더 선택을 사용하려면 Cloudflare Worker에 최신 worker.mjs를 배포해 주세요.'
  : account
  ? '프레임 폴더를 '+account+' 계정에 뷰어로 공유해 주세요. 선택한 폴더의 PNG는 부스에 표시됩니다.'
  : 'Cloudflare Worker에 DRIVE_SERVICE_ACCOUNT_JSON을 등록하면 폴더를 선택할 수 있어요.'
 admin('driveFolderStatus').textContent=folder?'현재 폴더 · '+(folder.name||folder.id):''
}

admin('refreshFolders').onclick=async event=>{
 const button=event.currentTarget,select=admin('driveFolder'),status=admin('driveFolderStatus')
 const token=adminToken
 button.disabled=true
 status.textContent='공유된 폴더를 찾는 중…'
 try{
  const {folders}=await readService('/admin/drive-folders',{token})
  if(token!==adminToken)return
  const previous=select.selectedOptions[0]
  const oldId=previous.value
  const oldName=previous.textContent
  select.replaceChildren(new Option('폴더 선택',''))
  for(const folder of folders)select.add(new Option(folder.name,folder.id))
  if(oldId&&!folders.some(folder=>folder.id===oldId))select.add(new Option(oldName,oldId))
  select.value=oldId
  status.textContent=folders.length?'폴더를 고른 뒤 설정을 저장하세요.':'공유된 폴더가 없어요. 폴더 공유 권한을 확인해 주세요.'
 }catch(error){
  if(token===adminToken)status.textContent=error.message
 }finally{
  if(token===adminToken)button.disabled=false
 }
}
admin('driveFolder').onchange=()=>{admin('driveFolderLink').value=''}

function requestedDriveFolder(){
 const link=admin('driveFolderLink').value.trim()
 if(!link)return admin('driveFolder').value
 if(/^[A-Za-z0-9_-]{8,160}$/.test(link))return link
 try{
  const url=new URL(link)
  const id=url.pathname.match(/\/folders\/([A-Za-z0-9_-]{8,160})(?:\/|$)/)?.[1]
  if(url.origin==='https://drive.google.com'&&id)return id
 }catch{
  // A malformed link should keep the current folder in place.
 }
 throw new Error('Google Drive 폴더 주소나 폴더 ID를 입력해 주세요.')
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
  setDriveFolderControls(result.drive)
  const {providerReady=false,sender=''}=result.mail||{}
  admin('mailSettings').hidden=false
  admin('mailSender').value=sender
  admin('enableMail').disabled=!providerReady
  admin('mailStatus').textContent=!result.mail
   ? 'Cloudflare Worker를 ZIP의 최신 worker.mjs로 업데이트해 주세요.'
   : providerReady
    ? 'Resend에서 인증한 발신 주소를 입력해 주세요.'
    : 'Cloudflare Worker에 RESEND_API_KEY를 Secret으로 등록하면 이메일 발송을 시작할 수 있어요.'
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
   const sender=admin('mailSender').value.trim()
   if(sender)data.sender=sender
   const folder=requestedDriveFolder()
   if(folder&&folder!==savedDriveFolder)data.driveFolderId=folder
   const { kioskToken } = await readService('/admin/settings', { method: 'PUT', token: adminToken, data })
   if (kioskToken) sessionStorage.setItem(kioskTokenKey, kioskToken)
  }
  location.assign('./')
 })
}

admin('serverSetup').onsubmit=event=>{
 event.preventDefault()
 runAdmin(event.submitter,async()=>{
  if(serviceUrl||(readLocalBooth()&&!unlockedPinHash))throw new Error('관리자 PIN을 입력해 주세요.')
  const address=new URL(admin('workerUrl').value.trim())
  if(address.protocol!=='https:'||address.username||address.password||address.pathname!=='/'||address.search||address.hash){
   throw new Error('Worker의 HTTPS 원본 주소만 입력해 주세요.')
  }
  const reply=await fetch(address.origin+'/connection',{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!reply.ok||(await reply.json()).app!=='SS4CUT')throw new Error('SS4CUT Worker 주소와 SITE_ORIGIN을 확인해 주세요.')
  localStorage.setItem(localServiceKey,address.origin)
  location.reload()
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
