# 찰칵! 학예제 네컷

기본 부스 설정과 이 PC의 프레임 폴더 연결은 **관리자**에서 바로 시작할 수 있습니다. 서버의 Drive 목록과 여러 기기에서 공유하는 관리자 설정은 [서버 배포 안내](backend/DEPLOY.md)를 참고하세요.

## GitHub Pages에서 열기

1. GitHub에서 전용 저장소를 만듭니다. GitHub Free 계정이라면 공개 저장소를 사용합니다. 학생 사진은 저장소에 올리지 마세요.
2. 압축을 풀고 `index.html`, `ui.css`, `manifest.webmanifest`, `drive-config.js`, `retouch.js`, `admin.html`, `admin.js`, `service-config.js`, `service.js`, `booth-folder.js`, `frame-layouts.js`, `assets/`를 Pages 배포 폴더에 올립니다. 폴더 구조를 유지하고 기존 `drive-config.js`와 `service-config.js`의 설정을 보존합니다. `backend/`는 Cloudflare용 배포 파일입니다.
3. 저장소 Settings → Pages → Build and deployment에서 Deploy from a branch를 고르고 main과 /(root)를 지정한 뒤 Save를 누릅니다.
4. 배포가 끝나면 Pages의 Visit site로 HTTPS 주소를 확인합니다. 태블릿 Safari 또는 Chrome에서 이 주소를 열고 촬영 시작하기를 눌러 카메라를 허용합니다.

[GitHub Pages 공식 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 바로가기로 전체 화면 열기

- **Windows 부스와 RP-108 직접 인쇄** · ZIP 전체를 풀고 `windows/SS4CUT.exe`를 열면 포토부스와 인쇄 연결이 함께 시작합니다. 자주 쓰려면 이 실행 파일의 바탕화면 바로가기를 만드세요. F11로 전체 화면을 나올 수 있고, Windows 알림 영역의 SS4CUT 아이콘에서 부스를 다시 열거나 종료할 수 있습니다.
- **웹사이트 전체 화면 바로가기** · `.\windows\Create-SS4CUT-Fullscreen-Shortcut.ps1`에 공개 웹사이트 주소를 입력해 만들 수 있습니다. 이 방식에서는 브라우저의 일반 인쇄 창을 사용합니다.
- **홈 화면 또는 설치한 웹 앱** · 부스 주소를 열고 브라우저의 **앱 설치** 또는 **홈 화면에 추가**를 사용한 뒤 생성된 아이콘을 엽니다. 기기가 웹 앱의 전체 화면 모드를 지원하면 바로 적용됩니다. 창 모드로 열린 경우 부스 상단에 **전체 화면** 버튼이 표시되면 눌러 전환합니다.

[웹 앱 화면 모드 안내](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display)

## 행사 전 리허설

- 사진 하단 기본 문구는 `ss4cut`이며 영문 서체는 Montserrat Black입니다. **관리자**에서 로그인한 뒤 문구와 촬영 간격을 정하고 **저장하고 부스로 돌아가기**를 누릅니다. 카메라 없이 체험하기는 그림으로 작동합니다.
- 서버를 연결하지 않은 경우 PIN과 부스 설정은 사용 중인 브라우저에만 저장되고, 다음 촬영에 적용됩니다. 이 PIN은 부스 화면에서 실수로 설정을 여는 것을 막는 기기용 잠금입니다. 다른 기기와 설정을 공유하거나 서버에서 접근을 제어해야 할 때는 서버 관리자 모드를 사용합니다.
- 태블릿을 고정하고 충전기와 네트워크를 확인합니다. 화면 자동 잠금 시간을 조절하고 촬영 구도를 맞춥니다. 전면 카메라는 미리보기와 결과가 모두 좌우 반전됩니다.
- 기본 촬영 형태는 **세로형 2×2**입니다. 관리자에서 **가로형 2×2 선택 허용**을 켜고 저장하면 촬영 전에 가로형도 고를 수 있습니다. 카메라 열기 → 여섯 컷 연속 촬영을 누르면 매번 3초, 5초 또는 10초를 세고 총 6장을 촬영합니다. 원하는 순서대로 사진 4장을 선택한 뒤 **네 컷 만들기**를 누릅니다. 편집 화면에서 SS4CUT 기본 프레임 4종, Drive 또는 기기의 PNG, 보정을 선택할 수 있습니다. 다시 찍기를 누른 경우 바꿀 사진을 선택해 촬영합니다.
- **사진 저장**을 누르면 두 형식 모두 위 두 장, 아래 두 장으로 저장됩니다. 세로형 JPEG는 1200 × 1776이고 가로형은 1776 × 1200입니다. 기기가 지원하면 공유하기에서 전달 방법을 선택할 수 있습니다.
- 완료 후 사진 지우고 종료를 누릅니다. 2분간 조작이 없어도 앱의 촬영 내용이 초기화됩니다. 백그라운드에서는 브라우저가 타이머를 지연할 수 있습니다.

## 프레임, 인쇄, 전달

- 편집 화면의 **프레임 제작용 PNG 받기**로 현재 레이아웃의 틀을 저장합니다. 사진 영역은 투명하게 두고 하단에는 앱이 문구와 날짜를 넣을 공간을 남겨 주세요. 세로형은 1200 × 1776, 가로형은 1776 × 1200입니다. 기존 가로형 1200 × 1130을 자동으로 변환하고, 기존 세로형 1200 × 3552 및 1200 × 3600은 2×2로 변환합니다.
- **관리자**에서 **카메라 없이 체험하기 허용**을 켜면 시작 화면에 체험 버튼이 표시됩니다. **사진 불러오기 허용**을 켜면 촬영 형태를 고르는 화면에서 사진 4~6장을 불러올 수 있습니다. 두 기능은 기본 설정에서 꺼져 있습니다.
- 기본 프레임과 불러온 PNG 프레임 모두 사진 전체의 가로와 세로 크기를 각각 조정해 각 칸을 채웁니다. 사진 칸의 모서리 모양과 장식은 사진 위에 표시됩니다.
- 결과 화면에서는 자연 보정이 기본입니다. 맑은 톤, 따뜻한 톤, 흑백, 원본으로 바꿀 수 있고 피부 결과 밝기도 개별적으로 조절할 수 있습니다. 원본 보기는 잠시 비교하는 기능이며, 원본 자체를 저장하려면 보정 스타일에서 **원본**을 선택하세요.
- Pages에서 촬영하거나 불러온 사진은 기기 안에서 MediaPipe 얼굴 감지 모델로 분석합니다. 네 컷에 같은 강도로 보정을 적용하며, 얼굴이 여러 명이면 감지된 얼굴 영역을 각각 사용합니다. 브라우저에서 모델을 실행할 수 없거나 HTML을 로컬 파일로 열 경우 피부색을 기준으로 약하게 보정합니다. 사진 JPEG, 시스템 공유, CP1500 인쇄에 현재 보정값이 적용됩니다.
- **이메일 전송**에서 Gmail 앱으로 JPG를 공유하거나 Gmail 웹 작성창을 열 수 있습니다. 이메일은 Gmail에서 **보내기**를 누르면 발송됩니다.

참고한 운영 흐름은 [모두의네컷 소개 글](https://m.blog.naver.com/cheeeeerry-/224403919610)에서 확인할 수 있습니다.

## Gmail로 사진 보내기

- **Gmail 앱** · 파일 공유를 지원하는 기기에서 **이메일 전송 → JPG를 앱으로 공유**를 누르고 공유 메뉴에서 Gmail을 선택합니다. Gmail에서 받는 주소를 넣고 **보내기**를 누릅니다. 포토부스에 주소를 입력했다면 공유 전에 **받는 주소 복사** 버튼으로 주소를 복사해 두었다가 Gmail에 붙여넣을 수 있습니다.
- **Gmail 웹** · 포토부스를 사용하는 브라우저 프로필에서 Gmail에 로그인합니다. **이메일 전송**에서 받는 주소를 입력하고 **사진 저장 후 Gmail 웹 열기**를 누르면 받는 주소와 제목이 입력됩니다. 다운로드한 `ss4cut-….jpg`를 클립 아이콘으로 첨부하고 **보내기**를 누릅니다.

[Gmail 파일 첨부 안내](https://support.google.com/mail/answer/6584?hl=ko)

## Google Drive 프레임 가져오기

### 간편 연결

1. 부스 PC의 Chrome 또는 Edge로 GitHub Pages를 엽니다. Windows 파일 탐색기에 **Google Drive**가 보이면 그 안의 프레임 폴더를 사용할 수 있습니다. Drive가 표시되지 않으면 [데스크톱용 Google Drive](https://support.google.com/drive/answer/10838124?hl=ko)를 설치해 로그인하거나 PC의 일반 폴더를 사용하세요.
2. **관리자 → 이 PC의 프레임 폴더 → 프레임 폴더 선택**을 누릅니다. 탐색기에서 사용할 폴더를 한 번 선택하고 읽기 권한을 허용합니다.
3. 네 컷을 고르면 폴더 바로 아래의 PNG 중 현재 형태와 맞는 프레임이 기본 프레임 옆에 표시됩니다. 이미 편집 화면을 열어 두었다면 **프레임 새로고침**을 누르세요. 브라우저가 접근 권한을 다시 요청하면 **폴더 접근 허용**을 누릅니다.

연결은 현재 브라우저에 저장됩니다. PC 폴더를 연결하면 해당 부스에서 우선 사용합니다. **연결 해제**를 누르면 기존 서버 폴더 설정으로 돌아갑니다.

### 기존 연결 방식

- **서버 자동 목록** · **관리자 → 서버의 Google Drive 프레임 폴더**에서 서비스 계정에 공유된 폴더를 선택하고 저장합니다. 그 폴더의 PNG가 편집 화면의 프레임 카드 목록에 표시됩니다.

- **기기 파일 선택기 사용** · 네 컷 편집 화면에서 **기기에서 PNG 선택**을 누르고 파일 선택기의 Google Drive 위치에서 프레임을 고릅니다. Windows에서는 Drive 데스크톱 앱의 드라이브 위치를 사용할 수 있습니다. Drive 위치가 표시되지 않으면 Drive 앱이나 웹사이트에서 PNG를 기기에 내려받은 다음 선택하세요.
- **웹앱에서 바로 선택** · 아래 설정을 마친 뒤 네 컷 편집 화면에서 **Google Drive에서 선택**을 누르고 사용할 계정으로 로그인합니다. PNG를 선택하면 편집 화면에 바로 반영됩니다. 공유받은 PNG는 해당 계정에 파일 다운로드 권한이 있어야 합니다. 프레임 적용을 위해 파일 공유 범위를 공개로 바꿀 필요는 없습니다.

### 웹앱 직접 연결 설정

1. [Google Cloud 콘솔](https://console.cloud.google.com/)에서 프로젝트를 만들고 **Google Picker API**와 **Google Drive API**를 활성화합니다.
2. Google Auth Platform에서 앱 이름과 지원 연락처, 대상 사용자를 설정합니다. 외부 앱을 테스트 상태로 사용할 경우 행사 기기에서 로그인할 Google 계정을 테스트 사용자에 추가합니다. 권한은 `https://www.googleapis.com/auth/drive.file`을 사용합니다.
3. **웹 애플리케이션** 유형의 OAuth 클라이언트를 만들고 **승인된 JavaScript 원본**에 Pages 원본을 등록합니다. 예를 들어 배포 주소가 `https://example.github.io/photo-booth/`라면 `https://example.github.io`를 등록합니다.
4. 같은 프로젝트에서 웹용 API 키를 만듭니다. 웹사이트 제한에 실제 Pages 호스트를 등록하고(예: `https://example.github.io/*`), API 제한에 Google Picker API를 지정합니다.
5. `drive-config.js`의 `clientId`, `apiKey`, `projectNumber`에 각각 웹 OAuth 클라이언트 ID, 제한된 API 키, 숫자로 된 Cloud 프로젝트 번호를 넣고 Pages에 반영합니다. OAuth 클라이언트 비밀번호나 액세스 토큰을 파일에 넣지 마세요. 배포 후 행사 계정으로 직접 연결과 PNG 적용을 시험합니다.

[Google Picker 설정 안내](https://developers.google.com/workspace/drive/picker/guides/web-picker)

## Canon SELPHY CP1500 RP-108 인쇄

RP-108은 CP1500의 P 카세트에 넣는 **엽서(Postcard) 100 × 148 mm** 용지입니다.

1. Windows 프린터 목록에 CP1500을 추가하고 P 카세트에 RP-108 용지를 넣습니다. CP1500이 여러 대이면 사용할 기기를 Windows 기본 프린터로 지정합니다.
2. 압축을 푼 폴더에서 **`windows/SS4CUT.exe`**로 부스를 엽니다. 편집 화면의 **인쇄**를 누르면 RP-108 엽서 무테 설정이 자동 적용되고 CP1500 대기열에 한 장이 접수됩니다.
3. 드라이버가 100 × 148 mm 무테를 허용하지 않으면 용지를 소비하기 전에 앱에 이유가 표시됩니다. Windows의 CP1500 인쇄 기본 설정에서 **Postcard(P)**와 **Borderless(무테)**를 확인합니다.

직접 인쇄 부스 주소는 `http://127.0.0.1:18742`입니다. 기존 HTTPS 사이트와 브라우저 저장소가 별개라 관리자 PIN과 Drive 프레임 폴더 연결은 이 주소에서 한 번 설정합니다. Gmail은 같은 Chrome 프로필의 로그인 상태를 사용합니다.

일반 웹사이트에서 인쇄할 때는 브라우저 인쇄 창에서 **CP1500 → Postcard(P) → Borderless(무테)**를 선택합니다. 모바일에서는 저장한 JPG를 Canon SELPHY Photo Layout에서 열어 같은 용지 규격을 선택합니다.

[Canon CP1500 용지 사양](https://cam.start.canon/uk/P001/manual/html/UG-07_Reference_0070.html) · [Canon Windows 무테 인쇄 안내](https://cam.start.canon/en/P001/manual/html/UG-04_Print_PC_0050.html)

글꼴 및 얼굴 감지 구성요소의 라이선스 파일은 `assets/` 안에 있습니다. [Montserrat](https://github.com/JulietaUla/Montserrat) · [MediaPipe Face Detector](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector?tab=Web)

## 공용 기기 운영

촬영과 보정은 기기에서 처리합니다. 앱 공유는 선택한 앱에 JPG를 전달합니다. Gmail 웹으로 보내는 경우 받는 주소가 Gmail 작성창에 전달되고 JPG는 기기에 저장됩니다. 저장한 사진은 부스를 초기화한 후에도 다운로드 폴더에 남으며 기기 설정에 따라 동기화될 수 있습니다.
