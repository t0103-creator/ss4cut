# 찰칵! 학예제 네컷

## GitHub Pages에서 열기

1. GitHub에서 전용 저장소를 만듭니다. GitHub Free 계정이라면 공개 저장소를 사용합니다. 학생 사진은 저장소에 올리지 마세요.
2. 압축을 풀고 `index.html`, `ui.css`, `drive-config.js`, `retouch.js`, `README.md`, `assets/`를 `main` 브랜치 최상위에 올립니다. `assets/`의 폴더 구조도 유지하고, Google Drive를 이미 연결했다면 기존 `drive-config.js`의 값을 유지합니다. 별도 빌드나 설치가 필요 없습니다.
3. 저장소 Settings → Pages → Build and deployment에서 Deploy from a branch를 고르고 main과 /(root)를 지정한 뒤 Save를 누릅니다.
4. 배포가 끝나면 Pages의 Visit site로 HTTPS 주소를 확인합니다. 태블릿 Safari 또는 Chrome에서 이 주소를 열고 촬영 시작하기를 눌러 카메라를 허용합니다.

[GitHub Pages 공식 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 행사 전 리허설

- 사진 하단 기본 문구는 `ss4cut`이며 영문 서체는 Montserrat Black입니다. 설정에서 문구와 촬영 간격을 정할 수 있습니다. 페이지를 새로 열면 기본값으로 돌아갑니다. 카메라 없이 체험하기는 그림으로 작동합니다.
- 태블릿을 고정하고 충전기와 네트워크를 확인합니다. 화면 자동 잠금 시간을 조절하고 촬영 구도를 맞춥니다. 전면 카메라는 미리보기와 결과가 모두 좌우 반전됩니다.
- 촬영 전에 **세로형** 또는 **2×2**를 고릅니다. 카메라 열기 → 여섯 컷 연속 촬영을 누르면 매번 3초, 5초 또는 10초를 세고 총 6장을 촬영합니다. 원하는 순서대로 사진 4장을 선택한 뒤 **네 컷 만들기**를 누릅니다. 편집 화면에서 실제 결과를 보면서 기본 프레임 색상, Drive 또는 기기의 PNG, 보정을 바꿀 수 있습니다. 다시 찍기를 누른 경우 바꿀 사진을 선택해 촬영합니다.
- 프레임 색상을 고른 다음 사진 저장을 누르면 세로 1200 × 3552 또는 2×2 1200 × 1130 JPEG 파일이 다운로드됩니다. 기기가 지원하면 공유하기에서 전달 방법을 선택할 수 있습니다. 행사 전에 실제 기기로 파일을 열어 확인하세요.
- 완료 후 사진 지우고 종료를 누릅니다. 2분간 조작이 없어도 앱의 촬영 내용이 초기화됩니다. 백그라운드에서는 브라우저가 타이머를 지연할 수 있습니다.

## 프레임, 인쇄, 전달

- 편집 화면의 **프레임 제작용 PNG 받기**로 현재 레이아웃의 틀을 저장합니다. 사진 영역은 투명하게 두고 하단에는 앱이 문구와 날짜를 넣을 공간을 남겨 주세요. 세로형은 1200 × 3552, 2×2형은 1200 × 1130입니다. 기존 1200 × 3600 세로 PNG도 사용할 수 있으며, 네 개의 사진 칸은 그대로 두고 하단 문구 영역만 세로로 줄입니다.
- 카메라 대신 사진 4~6장 불러오기도 가능합니다. 가로 4:3 비율에 맞게 가운데를 기준으로 잘립니다. 공용 태블릿에서는 이전 사진이 보이지 않도록 파일 선택을 담당자가 도와주세요.
- 결과 화면에서는 자연 보정이 기본입니다. 맑은 톤, 따뜻한 톤, 흑백, 원본으로 바꿀 수 있고 피부 결과 밝기도 개별적으로 조절할 수 있습니다. 원본 보기는 잠시 비교하는 기능이며, 원본 자체를 저장하려면 보정 스타일에서 **원본**을 선택하세요.
- Pages에서 촬영하거나 불러온 사진은 기기 안에서 MediaPipe 얼굴 감지 모델로 분석합니다. 네 컷에 같은 강도로 보정을 적용하며, 얼굴이 여러 명이면 감지된 얼굴 영역을 각각 사용합니다. 브라우저에서 모델을 실행할 수 없거나 HTML을 로컬 파일로 열 경우 피부색을 기준으로 약하게 보정합니다. 사진 JPEG, 시스템 공유, CP1500 인쇄에 현재 보정값이 적용됩니다.
- 공유 · 이메일은 파일 공유를 지원하는 브라우저에서만 표시됩니다. 메일 앱을 선택하고 주소를 확인한 뒤 직접 전송합니다. 지원되지 않으면 저장한 JPEG를 메일에 첨부하세요.

참고한 운영 흐름은 [모두의네컷 소개 글](https://m.blog.naver.com/cheeeeerry-/224403919610)에서 확인할 수 있습니다.

## Google Drive 프레임 가져오기

- **기기 파일 선택기 사용** · 네 컷 편집 화면에서 **기기에서 PNG 선택**을 누르고 파일 선택기의 Google Drive 위치에서 프레임을 고릅니다. Windows에서는 Drive 데스크톱 앱의 드라이브 위치를 사용할 수 있습니다. Drive 위치가 표시되지 않으면 Drive 앱이나 웹사이트에서 PNG를 기기에 내려받은 다음 선택하세요.
- **웹앱에서 바로 선택** · 아래 설정을 마친 뒤 네 컷 편집 화면에서 **Google Drive에서 선택**을 누르고 사용할 계정으로 로그인합니다. PNG를 선택하면 편집 화면에 바로 반영됩니다. 공유받은 PNG는 해당 계정에 파일 다운로드 권한이 있어야 합니다. 프레임 적용을 위해 파일 공유 범위를 공개로 바꿀 필요는 없습니다.

### 웹앱 직접 연결 설정

1. [Google Cloud 콘솔](https://console.cloud.google.com/)에서 프로젝트를 만들고 **Google Picker API**와 **Google Drive API**를 활성화합니다.
2. Google Auth Platform에서 앱 이름과 지원 연락처, 대상 사용자를 설정합니다. 외부 앱을 테스트 상태로 사용할 경우 행사 기기에서 로그인할 Google 계정을 테스트 사용자에 추가합니다. 권한은 `https://www.googleapis.com/auth/drive.file`을 사용합니다.
3. **웹 애플리케이션** 유형의 OAuth 클라이언트를 만들고 **승인된 JavaScript 원본**에 Pages 원본을 등록합니다. 예를 들어 배포 주소가 `https://example.github.io/photo-booth/`라면 `https://example.github.io`를 등록합니다.
4. 같은 프로젝트에서 웹용 API 키를 만듭니다. 웹사이트 제한에 실제 Pages 호스트를 등록하고(예: `https://example.github.io/*`), API 제한에 Google Picker API를 지정합니다.
5. `drive-config.js`의 `clientId`, `apiKey`, `projectNumber`에 각각 웹 OAuth 클라이언트 ID, 제한된 API 키, 숫자로 된 Cloud 프로젝트 번호를 넣고 Pages에 반영합니다. OAuth 클라이언트 비밀번호나 액세스 토큰을 파일에 넣지 마세요. 배포 후 행사 계정으로 직접 연결과 PNG 적용을 시험합니다.

[Google Picker 설정 안내](https://developers.google.com/workspace/drive/picker/guides/web-picker)

## Canon SELPHY CP1500 인쇄

이 앱은 **엽서(Postcard) 100 × 148 mm 세로 용지**를 사용합니다. RP-108은 이 규격의 호환 용지입니다.

- **세로 스트립** · 같은 스트립 두 개를 한 장에 좌우로 배치합니다. 위아래 중앙의 작은 절단 표시를 이어 자르면 됩니다. 각 스트립의 사진 프레임 폭은 46 mm입니다.
- **2×2 프레임** · 용지 가운데에 한 개를 배치하고 비율을 유지합니다.
- **CP1500 인쇄** · 인쇄 창에서 SELPHY CP1500, Postcard, 세로 방향, 배율 100% 또는 실제 크기를 선택합니다. 머리글과 바닥글을 끄고, 드라이버가 제공하면 여백 없는 엽서 설정을 사용하세요. 프린터의 여백 없는 확대 때문에 실제 치수가 조금 달라질 수 있습니다.
- **인쇄용 JPG 저장** · 동일한 배치를 1200 × 1776 JPEG로 받습니다. 브라우저에서 Postcard 용지를 선택할 수 없는 기기에서는 이 파일을 Canon SELPHY Photo Layout 또는 기기의 사진 인쇄 기능으로 열어 엽서 용지를 선택하세요.

[Canon CP1500 용지 및 인쇄 사양](https://my.canon/en/consumer/selphy-cp1500/black/specification?category=printing)

글꼴 및 얼굴 감지 구성요소의 라이선스 파일은 `assets/` 안에 있습니다. [Montserrat](https://github.com/JulietaUla/Montserrat) · [MediaPipe Face Detector](https://developers.google.com/edge/mediapipe/solutions/vision/face_detector?tab=Web)

## 공용 기기 운영

앱은 사진을 서버에 보내지 않습니다. 저장한 사진은 초기화 후에도 다운로드 폴더에 남으며 기기 설정에 따라 동기화될 수 있습니다. 공유한 파일도 회수되지 않습니다. 담당자가 전송 대상을 확인하고 다음 팀이 이전 사진을 볼 수 없도록 다운로드 파일과 휴지통을 관리하세요.
