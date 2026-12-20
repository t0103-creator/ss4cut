# SS4CUT 서버 배포

GitHub Pages는 화면을 제공합니다. 이 Worker는 Drive 폴더 목록, 관리자 로그인과 설정, 이메일 발송을 담당합니다. 기존 Google Picker도 사용할 수 있으므로 Pages의 `drive-config.js`는 유지합니다.

한 대의 부스에서 문구와 촬영 간격만 관리한다면 Worker 설치는 필요하지 않습니다. `service-config.js`의 서버 주소를 비워 두고 GitHub Pages의 **관리자**를 열어 기기용 PIN을 등록하세요. 나중에 Worker를 연결하려면 관리자 화면의 **Drive 자동 목록 · 이메일 서버 연결**에 Worker 주소를 입력할 수 있습니다. 이 방법은 주소를 현재 브라우저에 저장합니다.

PC의 파일 탐색기에 있는 Drive 폴더를 사용한다면 **관리자 → 이 PC의 프레임 폴더**에서 연결할 수 있습니다. 자세한 순서는 [웹앱 README](../README.md#간편-연결)를 확인하세요.

## 처음 설치할 때

### 1. Cloudflare 대시보드에서 Worker를 연결합니다

1. [Cloudflare 대시보드](https://dash.cloudflare.com/)의 **Workers & Pages**에서 기본 Hello World Worker를 만들거나 이미 배포한 SS4CUT Worker를 엽니다.
2. Worker의 **Edit code**를 열어 이 폴더의 `worker.mjs` 내용 전체를 붙여넣고 **Deploy**를 누릅니다.
3. Cloudflare의 **D1 SQL Database**에서 `ss4cut` 데이터베이스를 만듭니다. 기존 SS4CUT의 경우 지금 사용하는 데이터베이스를 유지합니다.
4. Worker의 **Bindings → Add binding → D1 database**에서 이 데이터베이스를 선택하고 변수 이름을 **`DB`**로 입력합니다. 데이터베이스 테이블은 앱이 처음 연결할 때 자동으로 만들어집니다.
5. Worker의 **Settings → Variables and Secrets**에 아래 두 항목을 추가하고 배포합니다.

   | 이름 | 유형 | 입력값 |
   |---|---|---|
   | `SITE_ORIGIN` | Text | Pages 주소가 `https://example.github.io/ss4cut/`라면 `https://example.github.io` |
   | `ADMIN_PASSWORD` | Secret | 암호 관리자로 만든 16자 이상 관리자 비밀번호 |

[Cloudflare Worker 대시보드 배포](https://developers.cloudflare.com/workers/get-started/dashboard/) · [D1 연결](https://developers.cloudflare.com/d1/get-started/#3-bind-your-worker-to-your-d1-database) · [Worker 비밀값 설정](https://developers.cloudflare.com/workers/configuration/secrets/#via-the-dashboard)

### 2. GitHub Pages에서 Worker 주소를 연결합니다

1. `service-config.js`에 Worker의 HTTPS 주소를 입력합니다. 예를 들어 `window.SS4CUT_API = 'https://ss4cut-api.example.workers.dev';` 형식입니다. 브라우저에서 그 주소 끝에 `/settings`를 붙여 열면 문구와 촬영 간격이 JSON으로 표시됩니다.
2. Pages 배포 폴더에서 `index.html`, `ui.css`를 교체하고 `admin.html`, `admin.js`, `service-config.js`, `service.js`를 올립니다. 기존 `drive-config.js`, `retouch.js`, `assets/`가 있으면 유지합니다. 처음 설치라면 `retouch.js`, `assets/`, `drive-config.js`도 포함합니다.
3. Pages의 **관리자**에서 등록한 비밀번호로 로그인합니다. 문구와 촬영 간격을 입력하고 **저장하고 부스로 돌아가기**를 누릅니다. 새 촬영부터 저장한 값이 적용됩니다.

이전 SS4CUT 관리자 버전을 사용 중이라면 기존 Worker의 코드를 새 `worker.mjs`로 교체합니다. 기존 데이터베이스 연결과 비밀값을 사용합니다. GitHub에서는 `index.html`, `admin.html`, `admin.js`, `service.js`, `ui.css`를 교체하고 `service-config.js` 및 `drive-config.js`의 기존 값을 유지합니다.

## 선택 설정

### Google Drive 프레임 자동 목록

1. Google Cloud 프로젝트에 Google Drive API를 켭니다.
2. **IAM & Admin → Service Accounts**에서 SS4CUT 전용 서비스 계정을 만듭니다. 프로젝트 전체에 접근하는 역할을 추가할 필요는 없습니다.
3. Google Drive에서 프레임 전용 폴더를 만들고, 서비스 계정 이메일에 **뷰어**로 공유합니다. 폴더 URL의 `/folders/` 뒤에 있는 값이 폴더 ID입니다. 이 폴더에는 부스 방문객이 볼 PNG 프레임만 넣으세요. 앱의 목록은 해당 폴더의 바로 아래에 있는 PNG를 표시합니다.
4. 서비스 계정용 JSON 키를 만듭니다. Worker **Settings → Variables and Secrets**에 전체 JSON을 `DRIVE_SERVICE_ACCOUNT_JSON` **Secret**으로 등록합니다. 기존 Picker의 OAuth 클라이언트 설정은 그대로 사용합니다. Workspace에서 키 생성을 막는 경우 조직 관리자에게 해당 정책을 확인하세요.
5. SS4CUT의 **관리자 → Google Drive 프레임 폴더 → 폴더 목록 불러오기**에서 공유한 폴더를 선택합니다. 목록에 없으면 폴더 링크 또는 ID를 입력합니다. **저장하고 부스로 돌아가기**를 누르면 등록한 폴더가 부스에 적용됩니다. 기존 `DRIVE_FOLDER_ID` 환경값이 있다면 관리자에서 폴더를 저장하기 전까지 기본값으로 사용합니다.
6. 네 컷 편집 화면을 열면 선택한 폴더 바로 아래의 PNG가 기본 프레임과 같은 카드 영역에 표시됩니다. 편집 화면을 열어 둔 동안 파일을 올렸다면 **Drive 새로고침**을 누릅니다. 폴더를 바꾸면 이전 폴더의 프레임은 자동 목록에서 빠집니다.

[Google Drive 파일 목록 API](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list) · [Google 서비스 계정 인증](https://developers.google.com/identity/protocols/oauth2/service-account)

### 이메일 발신

1. Resend에서 발신 도메인의 DNS 인증을 완료하고 발송 권한이 있는 API 키를 만듭니다.
2. Worker에 API 키를 `RESEND_API_KEY` **Secret**으로 등록합니다.
3. 부스 기기에서 관리자로 로그인하고 **이메일 발송 → 발신 이메일**에 인증한 도메인의 주소를 입력합니다. 이전에 `MAIL_FROM`을 설정했다면 그 주소가 기본값으로 표시됩니다. **이 탭에서 이메일 발송 시작**을 체크하고 **저장하고 부스로 돌아가기**를 누릅니다. 최대 8시간 동안 같은 탭에서 발송할 수 있습니다. 재시작하면 이전 발송 세션이 끝납니다. 행사 종료 시 관리자의 **현재 이메일 발송 세션 종료**를 누릅니다.

[Resend 도메인 설정](https://resend.com/docs/dashboard/domains/introduction) · [이메일 발송 API](https://resend.com/docs/api-reference/emails/send-email)

관리자 비밀번호, 서비스 계정 JSON, Resend 키는 Worker의 Secret으로 보관합니다. 서버는 전송을 요청한 사진과 받는 주소를 이메일 서비스에 전달합니다. 발송 접수와 수신 상태는 Resend 대시보드에서 확인할 수 있습니다. 발송은 부스 탭당 분당 6회, 주소당 시간당 5회, 전체 하루 150회로 제한합니다.
