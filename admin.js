const admin = id => document.getElementById(id)
let adminToken = ''

function revealControls(open) {
 admin('login').hidden = open
 admin('controls').hidden = !open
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
  const result = await readService('/admin/login', { method: 'POST', data: { password } })
  adminToken = result.token
  admin('caption').value = result.settings.caption
  admin('delay').value = result.settings.delay
  revealControls(true)
 })
}

admin('boothSettings').onsubmit = event => {
 event.preventDefault()
 runAdmin(event.submitter, async () => {
  const data = { caption: admin('caption').value.trim(), delay: Number(admin('delay').value) }
  await readService('/admin/settings', { method: 'PUT', token: adminToken, data })
  admin('adminMessage').textContent = '저장했습니다. 부스를 다시 열거나 다음 촬영을 시작하면 적용됩니다.'
 })
}

admin('enableMail').onclick = event => runAdmin(event.currentTarget, async () => {
 const { token } = await readService('/admin/kiosk', { method: 'POST', token: adminToken })
 sessionStorage.setItem(kioskTokenKey, token)
 admin('adminMessage').textContent = '이메일 발송을 열었습니다. 같은 탭에서 부스로 돌아가세요.'
})

admin('disableMail').onclick = event => runAdmin(event.currentTarget, async () => {
 await readService('/admin/kiosk', { method: 'DELETE', token: adminToken })
 sessionStorage.removeItem(kioskTokenKey)
 admin('adminMessage').textContent = '이메일 발송을 종료했습니다.'
})

admin('logout').onclick = event => runAdmin(event.currentTarget, async () => {
 try { await readService('/admin/logout', { method: 'POST', token: adminToken }) }
 finally { adminToken = ''; revealControls(false) }
})

window.addEventListener('pagehide', () => {
 adminToken = ''
 revealControls(false)
})
