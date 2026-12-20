# SS4CUT 서버 배포

GitHub Pages는 화면을 제공합니다. 이 Worker는 Drive 폴더 목록, 관리자 로그인과 설정, 이메일 발송을 담당합니다. 기존 Google Picker도 사용할 수 있으므로 Pages의 `drive-config.js`는 유지합니다.

## 1. Google Drive 폴더

1. Google Cloud 프로젝트에 Google Drive API를 켭니다.
2. **IAM & Admin → Service Accounts**에서 SS4CUT 전용 서비스 계정을 만듭니다. 프로젝트 전체에 접근하는 역할을 추가할 필요는 없습니다.
3. Google Drive에서 프레임 전용 폴더를 만들고, 서비스 계정 이메일에 **뷰어**로 공유합니다. 폴더 URL의 `/folders/` 뒤에 있는 값이 폴더 ID입니다. 이 폴더에는 부스 방문객이 볼 PNG 프레임만 넣으세요. 앱의 목록은 해당 폴더의 바로 아래에 있는 PNG를 표시합니다.
4. 서비스 계정용 JSON 키를 만듭니다. 기존 Picker의 OAuth 클라이언트 설정과 별개입니다. Workspace에서 키 생성을 막는 경우 조직 관리자에게 정책에 맞는 서비스 계정 사용을 요청하세요.

[Google Drive 파일 목록 API](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list) · [Google 서비스 계정 인증](https://developers.google.com/identity/protocols/oauth2/service-account)

## 2. 이메일 발신

Resend에서 보유한 발신 도메인을 등록하고 DNS 인증을 완료합니다. 발송 권한이 있는 API 키를 만듭니다. `MAIL_FROM`에는 인증한 도메인의 주소를 사용합니다. 손님은 완성 화면에서 받는 주소만 입력합니다.

[Resend 도메인 설정](https://resend.com/docs/dashboard/domains/introduction) · [이메일 발송 API](https://resend.com/docs/api-reference/emails/send-email)

## 3. Cloudflare Worker 배포

Node.js와 Wrangler를 사용할 수 있는 환경에서 이 `backend/` 폴더를 엽니다.

```sh
npx wrangler login
npx wrangler d1 create ss4cut
```

`wrangler.toml`의 네 값을 채웁니다.

| 항목 | 값 |
|---|---|
| `database_id` | 위에서 만든 D1 데이터베이스 ID |
| `SITE_ORIGIN` | Pages 원본 주소. 예를 들어 Pages가 `https://example.github.io/ss4cut/`이면 `https://example.github.io` |
| `DRIVE_FOLDER_ID` | 공유한 프레임 폴더 ID |
| `MAIL_FROM` | 인증한 주소. 예를 들어 `SS4CUT <photos@example.com>` |

```sh
npx wrangler d1 execute ss4cut --remote --file=./schema.sql
npx wrangler deploy
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put RESEND_API_KEY
```

`ADMIN_PASSWORD`에는 암호 관리자로 생성한 16자 이상 비밀번호를 입력합니다. Cloudflare 대시보드의 해당 Worker **Settings → Variables and Secrets**에서 `DRIVE_SERVICE_ACCOUNT_JSON`을 **Secret**으로 추가하고 서비스 계정 JSON의 전체 내용을 붙여넣습니다. 관리자 비밀번호, 서비스 계정 JSON, Resend 키는 GitHub에 올리지 않습니다.

[Wrangler로 D1 설정](https://developers.cloudflare.com/d1/get-started/) · [Worker 비밀값 관리](https://developers.cloudflare.com/workers/configuration/secrets/)

## 4. GitHub Pages 연결과 행사 운영

1. `service-config.js`의 빈 값에 Worker의 HTTPS 주소를 넣습니다. 예를 들어 `window.SS4CUT_API = 'https://ss4cut-api.example.workers.dev';`와 같은 형식입니다.
2. Pages 배포 폴더에서 `index.html`, `ui.css`를 교체하고 `admin.html`, `admin.js`, `service-config.js`, `service.js`를 추가합니다. 기존 `drive-config.js`, `retouch.js`, `assets/`를 유지합니다. 안내서도 바꾸려면 `README.md`를 함께 올립니다.
3. 부스에서 사용할 브라우저 탭으로 Pages에 접속하고 **관리자**에 로그인합니다. 하단 문구와 촬영 간격을 저장한 다음 **이 탭의 이메일 발송 시작**을 누릅니다. **부스로 돌아가기**를 눌러 같은 탭을 유지합니다. 토큰은 최대 8시간 유효하며, 다시 시작하면 이전 발송 세션이 종료됩니다. 관리자 로그아웃 후에도 발송을 시작한 탭에서는 세션 만료까지 이메일을 보낼 수 있습니다.
4. 테스트 네 컷을 만들어 **Drive 프레임**에서 PNG를 고릅니다. **이메일 전송**에서 운영자 이메일을 입력하고 수신함과 스팸함을 확인합니다.
5. 행사 종료 후 관리자 페이지에서 **이 탭의 이메일 발송 종료**를 누릅니다.

서버는 사진 JPEG를 이메일 서비스에 전달하며 D1에는 사진이나 평문 이메일 주소를 저장하지 않습니다. 발송 접수와 최종 수신 여부는 Resend 대시보드에서 확인할 수 있습니다. 발송은 부스 탭당 분당 6회, 주소당 시간당 5회, 전체 하루 150회로 제한합니다. 이메일 수신 확인을 위해 먼저 운영자 주소로 시험 발송하세요.
