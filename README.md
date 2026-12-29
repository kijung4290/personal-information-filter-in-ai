# Personal Information Filter in AI

[한국어 설치 방법](#설치) · [English guide](#english-guide) · [Download ZIP](https://github.com/kijung4290/personal-information-filter-in-ai/releases/latest)

**Switch to English** by opening the extension and choosing **English** from the **한국어** menu at the top.

Claude·ChatGPT·Gemini에 개인정보가 든 글이나 파일을 보내려 하면, **AI 회사 서버로 나가기 전에** 멈추고 알려 주는 크롬 확장프로그램입니다.

AI가 "개인정보라 답할 수 없습니다"라고 거절해도 내용은 이미 서버로 전송된 뒤입니다. 그래서 전송되기 전에 내 PC에서 먼저 거릅니다. 다른 프로그램에 붙여넣어 검사받을 필요 없이, 평소 쓰던 화면에서 그대로 작동합니다.

> **시험판(0.6.4)입니다.** 놓치는 경우가 있으니 [막지 못하는 것](#막지-못하는-것)과 [확인한 범위](#확인한-범위)를 먼저 읽고, 지어낸 이름과 번호로 시험해 본 뒤 쓰세요.

![개인정보가 있어 전송을 멈춘 확인 창(시험용 화면, 지어낸 이름과 번호)](docs/dialog.png)

## 언어 설정

확장 아이콘을 누르고 상단의 **한국어** 메뉴에서 **English**를 선택하세요. 같은 메뉴에서 한국어로 돌아올 수 있습니다. 처음에는 한국어로 표시되고 선택한 언어는 이 PC의 크롬 프로필에 저장됩니다.

- 설정, 입력칸의 방패, 확인 창과 새로 여는 파일 작업 창에 적용됩니다. 이미 열어 둔 파일 작업 창은 작업을 마친 뒤 다시 여세요.
- 새로 가리는 값은 영어에서 `[Name1]`, `[Phone1]`처럼 표시됩니다. 같은 대화에서 이미 만든 표시는 언어를 바꿔도 유지됩니다.
- **탐지 범위는 두 언어에서 같습니다.** 한국어 이름과 국내 번호 중심의 규칙을 사용합니다. 영어 이름이나 해외 주소·전화번호를 놓칠 수 있습니다. 반드시 가려야 할 표현은 **꼭 막을 말**에 추가하세요.
- 크롬 확장 관리 화면의 이름은 두 언어에서 같고, 설명은 크롬 표시 언어를 따릅니다.

## 0.6.4 주요 기능

기존 폴더를 옮겼다면 이전 확장을 끄고 새 경로에서 다시 로드하세요. 경로가 바뀌면 별도 확장으로 등록되어 설정을 다시 지정해야 할 수 있습니다.

- **AI 필터 · 파일 검토 분리 설정** — 설정 상단에서 **AI 필터**(질문 입력·전송·요청 검사)와 **파일 검토**(파일 선택·드래그·붙여넣기 검사)를 따로 켜고 끌 수 있습니다. 기본값은 둘 다 켜짐이며, 열린 탭과 방패 상태 문구에 바로 반영됩니다.
- **드래그 첨부 안정화** — Claude·Gemini·ChatGPT에서 끌어다 놓은 파일을 검사한 뒤 해당 채팅의 첨부 입력으로 한 번만 전달해, 검토 후 허용·깨끗한 파일 첨부가 정상 동작하도록 개선했습니다.
- **보내기 전에 확인** — 화면 오른쪽 아래 방패를 누르면 전송하지 않고 검사할 수 있습니다. 원문과 가린 글을 비교하고, 가릴 항목만 선택하세요.
- **복원·파일** — 현재 대화의 가명을 확장 창에서 복원하거나, PC에서 가린 문서 사본을 만듭니다.
- **사회복지·엄격 모드** — 사례·요양번호와 건강·수급 정보도 검사합니다.
- **사이트** — 기본 세 사이트를 개별로 켜고 끌 수 있습니다. Copilot, Perplexity, Google AI Studio, NotebookLM, Grok은 허용한 사이트에만 적용하는 시험 기능입니다.
- **통계** — 오늘 전송을 멈춘 항목 수, 이번 달 가림·파일 검사 횟수와 종류별 건수를 PC에서 확인하거나 지울 수 있습니다.

[개인정보 처리 안내](docs/PRIVACY.md) · [제출 준비와 권한 설명](docs/STORE.md)

## 설치
1. [GitHub 릴리스](https://github.com/kijung4290/personal-information-filter-in-ai/releases/latest)에서 **personal-information-filter-in-ai-0.6.4.zip**을 받아 계속 사용할 폴더에 압축을 풉니다.
2. 크롬 주소창에 `chrome://extensions`를 입력하고 오른쪽 위 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 누르고 **manifest.json이 바로 보이는 폴더**를 고릅니다. 소스 코드 ZIP을 받았다면 그 안의 `extension` 폴더입니다.
4. 이미 열려 있던 Claude·ChatGPT·Gemini 탭을 새로고침합니다.

- 설치한 뒤 폴더를 지우거나 옮기면 작동하지 않습니다.
- 새 버전은 폴더를 바꿔 넣고 `chrome://extensions`에서 새로고침(↻)을 누릅니다.
- 크롬 130 이상이 필요합니다.
- 추가 사이트는 설정 → **사이트**에서 선택해 해당 사이트만 허용한 뒤, 열린 탭을 새로고침합니다. 권한을 해제한 뒤에도 새로고침하세요.
- `dist/`의 설치용 ZIP을 직접 빌드했다면 압축을 푼 폴더 자체에 `manifest.json`이 있습니다. 이 경우 그 폴더를 선택하세요.

## 사용 방법
### 글을 보낼 때
평소처럼 쓰고 전송합니다. 개인정보가 없으면 아무것도 뜨지 않습니다. 있으면 확인 창이 뜹니다.

| 단추 | 하는 일 |
|---|---|
| 돌아가서 고치기 | 전송하지 않고 입력칸으로 돌아갑니다. 쓴 글은 그대로 있습니다. |
| 가린 글 복사 | 미리보기에 표시된 글을 복사합니다. 선택하지 않은 원문이 남아 있는지 확인하세요. |
| 가린 글로 바꾸기 | `김민수 씨 010-2345-6789` → `[이름1] 씨 [전화번호1]`. 확인하고 직접 전송합니다. 적용 직후 12초 동안 입력 내용이 바뀌지 않았으면 ‘되돌리기’로 원문으로 돌아갈 수 있습니다. |
| 그대로 보내기 | 창에 나온 값을 1분 동안 허용하고 전송합니다. 고위험 번호, 비밀키, 꼭 막을 말 등 필수 항목이 검출되면 나오지 않습니다. |
| 개인정보 아님 | 이 값만 예외에 등록하고 확인 창을 닫습니다. 글과 파일 모두 자동으로 전송하지 않습니다. |

같은 이름에는 같은 표시를 붙입니다. 전화번호의 띄어쓰기·하이픈 차이는 무시합니다. 김민수와 박민수가 함께 나올 때 ‘민수’는 별도 표시로 제안합니다. 확인 창에서 어느 사람을 뜻하는지 선택할 수 있습니다. 성명까지 같은 사람은 구분하지 못합니다.

**방패 위치 바꾸기** — 기본 위치는 오른쪽 아래입니다. 방패의 상태 문구를 원하는 곳으로 끌면 이 PC의 다른 보호 탭에도 적용됩니다. 방패 옆 **설정 → 보호 설정 → 방패 위치**에서 네 모서리를 선택하거나 **오른쪽 아래 (기본)**로 되돌리세요. 방패가 숨겨져 있으면 확장 아이콘에서 **화면에 실시간 검사 상태 표시**를 켜세요.

**방패**에 ‘입력칸 검사 중’, ‘AI 필터 중 · 파일 꺼짐’, ‘파일 검토 중’, ‘검사 꺼짐’, ‘개인정보’, ‘전송 제한’, ‘보호 꺼짐’ 등이 표시됩니다. 입력칸을 찾지 못하거나 보호 확인이 필요하다고 나오면 새로고침한 뒤 가상 자료로 확인하세요. 방패는 모든 전송 경로를 검증했다는 표시가 아닙니다.

### AI 답변에 원래 이름 넣기

1. 확인 창에서 가린 글을 적용하거나 복사합니다. AI에 보낼 내용과 가명을 확인합니다.
2. AI의 답변을 직접 복사합니다. 같은 대화 탭에서 확장 아이콘 → **복원·파일**을 열고 붙여 넣습니다.
3. **결과 확인**을 눌러 이름이 맞는지 검토한 뒤 필요한 경우에만 복사합니다. 확장이 복원한 내용을 사이트에 입력하지 않습니다. 복사한 글은 클립보드에 남습니다.
4. 마치면 **대화 연결 지우기**를 누릅니다. 탭 새로고침·닫기 및 다른 대화 주소로 이동할 때 연결이 사라집니다. 첫 질문 직후 대화 주소가 생길 때는 이어질 수 있습니다. 주소가 그대로인 화면에서 다른 상담으로 넘어갈 때는 직접 지우세요.

표시를 AI가 바꾼 경우와 고위험 번호·비밀키는 복원되지 않습니다. 연결이 없는 표시는 그대로 남습니다. 가명만으로 사람을 정확히 식별할 수 없으므로 다른 대화의 답변을 섞지 마세요.

### 파일을 올릴 때
파일은 전송을 누르기 전, 고르는 순간 올라갑니다. 그래서 고르기·끌어다 놓기·붙여넣기를 먼저 멈추고 검사합니다.

| 파일 | 검사 방법 |
|---|---|
| 텍스트(TXT·CSV·MD 등), 워드, 엑셀, 파워포인트, 한글(HWP·HWPX) | 글자를 모두 읽어 검사합니다. |
| PDF | 글자를 읽고, 스캔한 쪽은 글자 인식(OCR)으로 읽습니다. |
| 사진(PNG·JPG 등), 문서 안에 붙은 그림 | 글자 인식으로 읽습니다. 놓칠 수 있으므로, 찾은 것이 없어도 올리기 전에 한 번 묻습니다. |
| 암호가 걸린 파일, 배포용 한글 문서, RTF, 그 밖의 형식 | 읽지 못한다고 알리고 올려도 되는지 묻습니다. |

글자 문서는 보통 1초 안에, 사진은 한 장에 2~5초 안에 끝납니다. 사진이 많은 PDF나 아주 긴 캡처는 20초쯤까지만 읽고, 못 본 부분이 얼마나 되는지 알려 줍니다. PDF 서식에 입력한 값도 검사합니다.

- 엑셀 표처럼 글자와 그림이 함께 복사된 내용은 글자만 넣습니다.

### 가린 사본 저장

**복원·파일 → 파일 작업 창 열기** 또는 업로드 확인 창의 **사본 만들기 열기**를 누릅니다. 확장 전용 창에서 원본을 다시 선택합니다. 사본을 만들 때는 평소에 끈 종류와 예외를 포함해 모든 검사를 적용합니다. 파일을 자동으로 AI 사이트에 첨부하지 않습니다.

![가상 CSV의 개인정보를 가린 사본 미리보기](docs/files.png)

- CSV·TSV는 같은 형식 또는 TXT, XLSX는 새 XLSX 통합 문서 또는 TXT로 저장할 수 있습니다. CSV·TSV에서 수식으로 실행될 수 있는 셀 앞에 작은따옴표를 붙입니다.
- 엑셀은 읽을 수 있는 셀 값을 글자로 옮깁니다. 시트 이름은 새로 붙입니다. 원본 시트 이름, 서식, 수식, 매크로, 그림은 보존하지 않습니다. 날짜·숫자는 원본의 내부 값으로 보일 수 있습니다.
- 한글·PDF·사진 및 다른 지원 문서는 추출한 내용으로 TXT 사본을 만듭니다. PDF는 쪽, 엑셀은 시트 파일명과 셀, 나머지는 추출한 글의 행 단위로 위치를 표시합니다.
- 인식이 불완전한 부분과 표에서 틀어진 행을 확인하고 원본과 대조하세요. 저장 후에도 사본에 개인정보가 남아 있을 수 있습니다.

### 설정
크롬 오른쪽 위 확장프로그램 목록에서 **Personal Information Filter in AI**를 누릅니다.

| 보호 모드 | 검사 기준 |
|---|---|
| 일반 | 선택한 종류를 검사합니다. 건강·수급 정보는 기본적으로 식별 정보가 함께 있을 때 알립니다. |
| 사회복지 | 사례번호·고객관리번호·장기요양인정번호와 단독 민감정보도 검사합니다. 해당 항목이 검출되면 그대로 보낼 수 없습니다. |
| 엄격 | 예외 설정을 무시하고 모든 종류를 검사합니다. 그대로 보내기와 읽지 못한 파일의 업로드를 막습니다. |

- **검사할 정보:** 종류별로 켜고 끕니다. 모드에 따라 필수인 항목은 해제할 수 없습니다.
- **꼭 막을 말:** 기관명, 사업명, 별칭처럼 항상 막을 말을 두 글자 이상으로 적습니다.
- **검사하지 않을 말:** 기관 대표번호처럼 보내도 되는 말을 추가합니다. "개인정보 아님"을 누른 값도 여기에 들어갑니다. 원문을 저장하지 않아 개수만 보이며, 빼려면 같은 말을 적고 **빼기**를 누릅니다.
- **막는 방식:** "그대로 보내기" 단추를 없애거나, 민감정보를 이름 없이도 알리게 할 수 있습니다.

## 작동 방식
```
글 입력 → 전송 버튼·엔터 → [확장이 먼저 멈춤] → PC 안에서 검사
                                                    ├ 개인정보 없음 → 그대로 전송
                                                    └ 개인정보 있음 → 확인 창
```

세 곳에서 막습니다.

1. **전송 버튼과 엔터:** 사이트보다 먼저 신호를 받아 입력칸을 검사합니다.
2. **파일과 긴 글 붙여넣기:** 고르거나 붙여넣는 순간 검사합니다. 개인정보가 든 긴 글은 사이트가 첨부 파일로 바꿔 바로 올리지 않도록 입력칸에 글자로 넣습니다.
3. **사이트가 보내는 요청:** 입력 중 임시 저장처럼 전송 전에 나가는 요청도, 입력칸의 개인정보가 섞여 있으면 막습니다. 1번에서 놓친 전송을 다시 거르는 역할도 합니다. 질문을 읽을 수 없는 형식으로 보내려 하면 통과시키지 않고 묻습니다.

### 무엇을 찾나
AI가 아니라 정해진 규칙(번호 형식, 앞뒤 단어, 흔한 이름)으로 찾습니다.

- 이름, 전화번호, 주소, 이메일, 생년월일
  - 표에서는 `성명`·`연락처` 같은 머리글을 보고 그 아래 칸을 찾으므로, 드문 성이나 외국 이름도 찾습니다.
  - `김민수`가 나온 글에서는 `민수가`, `민수 씨`도 같은 사람으로 봅니다.
- 주민·외국인번호, 여권·운전면허번호, 카드번호, 계좌번호, 사업자번호
- 비밀번호, API 키
- 민감정보(건강, 장애, 범죄경력 등)는 일반 모드의 기본 설정에서 "치매 프로그램 추천"은 통과하고, "김민수 씨는 치매"처럼 누구인지 알 수 있을 때 알립니다. 사회복지·엄격 모드에서는 단독으로도 알립니다.

## 데이터는 어디에 저장되나
| 데이터 | 위치 | 없어지는 때 |
|---|---|---|
| 입력한 글, 찾은 개인정보, `[이름1]`과 실제 이름의 연결 | 탭의 메모리(파일로 저장 안 함) | 대화 연결 삭제, 다른 대화로 이동, 탭 종료 또는 새로고침 |
| 검사하지 않을 말, "개인정보 아님"을 누른 값 | 이 PC의 크롬 저장소에 **원문 없이 지문(HMAC-SHA-256)만** | 설정에서 지우거나 확장을 삭제할 때 |
| 꼭 막을 말 | 이 PC의 크롬 저장소에 **AES-256-GCM으로 암호화해서** | 설정에서 지우거나 확장을 삭제할 때 |
| 보호 통계 | 오늘·이번 달 단위의 횟수와 종류별 건수 | 통계에서 지우거나 다음 기간 집계 시 덮어씀 |
| 켜고 끈 설정 | 이 PC의 크롬 저장소 | 확장을 삭제할 때 |

- 지문도 함께 암호화합니다. 암호 열쇠는 꺼내 볼 수 없는 형태로 확장 전용 공간에 따로 두며, PC 밖으로 나가지 않습니다. 구글 계정으로 동기화하지 않습니다.
- 0.3.0까지는 이 값들을 원문 그대로 저장했습니다. 0.4.0으로 올리면 자동으로 바꾸고 원문이 든 저장 파일을 지웁니다.
- 열쇠도 같은 PC에 있으므로, 이 PC의 사용자 계정을 완전히 장악한 사람이나 악성 프로그램까지 막지는 못합니다.
- 등록한 말을 읽지 못하면 검사를 건너뛰지 않고 전송을 막습니다.
- 개발자 서버가 없고, 확장이 외부로 보내는 내용이 없습니다. 이 점은 시험에서도 확인합니다.
- PDF와 사진을 읽는 도구([PDF.js, Tesseract.js](extension/vendor/README.md))는 확장 안에 들어 있어 인터넷에서 받지 않습니다. 이 도구는 **외부 접속이 금지된 확장 내부 페이지**(`reader.html`)에서만 돌아가므로, 파일 내용을 보내려 해도 크롬이 막습니다.
- "그대로 보내기"를 누르거나 검사에서 놓친 내용은 해당 AI 회사로 전송됩니다.

### 권한
기본 세 사이트의 입력칸을 검사하고 글을 고치기 위한 접근 권한이 필요합니다. 설정·통계 저장(`storage`), 로컬 열쇠 보관(`unlimitedStorage`), 사용자가 선택한 추가 사이트에 검사기를 등록하기 위한 권한(`scripting`)을 사용합니다. 추가 사이트 권한은 선택할 때만 요청합니다. 사이트를 끈 뒤 열려 있던 탭은 새로고침하세요.

## 막지 못하는 것
- 손글씨, 아주 흐리거나 작은 사진, 얼굴 사진(올리기 전에 묻기만 합니다)
- 드문 이름, 별명, "3층 사는 할머니"처럼 돌려 말한 내용
- 음성 입력, 구글 드라이브에서 바로 가져오는 파일
- 사이트가 별도 작업 공간(Web Worker) 등 확장이 볼 수 없는 통로로 보내는 요청. 이때는 전송 버튼·엔터·파일 단계에서만 막습니다.
- 데스크톱 앱, 휴대폰 앱, 다른 브라우저, 보호하지 않는 사이트

실수를 줄이는 도구이며 완벽한 차단을 보장하지 않습니다. 기관의 개인정보 처리 절차를 대신하지도 않습니다.

## 확인한 범위
- 크롬에서 기본 세 사이트의 모의 화면으로 전송·붙여넣기·요청·파일 검사를 시험했습니다. 추가 다섯 서비스는 허용된 시험용 프로필에서 각 주소에 모의 화면을 띄워 일반 입력칸과 임시 저장을 확인했습니다. 실제 서비스에 연결한 검증은 아닙니다.
- 추가 사이트는 일반 편집기·버튼·파일·붙여넣기 및 입력칸의 값이 요청에 섞이는 경우를 검사합니다. 별도의 질문 본문 분석은 기존 세 사이트에서 식별하는 요청 경로에만 적용합니다.
- 파일 읽기: 실제 한글(HWP) 문서 35개와 PDF 13개를 모두 읽음. 사진 글자 인식은 지어낸 신청서(기울고 흐린 사진 포함)로만 확인해, 실제 스캔본에서는 정확도가 더 낮을 수 있음
- 실제 서비스(Claude·Gemini·ChatGPT): 가상 시험 파일(개인정보 없는 파일 및 `test@example.com` 예시)로 드래그 첨부, 검토 후 허용·취소·중복 방지, AI 필터/파일 검토 개별 끄기 시 방패 상태 및 독립 동작을 질문 전송 없이 확인했습니다. 실제 OS 파일 탐색기에서의 마우스 드래그나 실제 질문 전송 경로 전체는 환경별로 다를 수 있습니다.

## 이용약관과 상표
개인이 만든 도구이며 지원 사이트 운영사의 승인이나 보증을 받지 않았습니다. 제품 이름은 각 회사의 상표이며, 어디에서 작동하는지 설명하려고만 썼습니다.

이 확장은 질문을 자동으로 보내거나, 답변을 수집하거나, 사용 제한과 안전장치를 우회하지 않습니다. 사용자가 쓴 글을 보내기 전에 확인할 뿐입니다. 다만 각 회사의 약관은 바뀔 수 있고 해석은 회사에 달려 있으니, 회사나 기관 계정이라면 내부 규정도 확인하세요.

## English guide

Personal Information Filter in AI is a beta Chrome extension that checks drafts and attachments locally on ChatGPT, Claude and Gemini. Detection focuses on Korean personal data. English names, international phone numbers and addresses may be missed. Try fictional examples first.

### Install and choose a language

1. In Chrome 130 or later, download **personal-information-filter-in-ai-0.6.4.zip** from [Releases](https://github.com/kijung4290/personal-information-filter-in-ai/releases/latest) and extract it to a permanent folder.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`. For a source archive, select its `extension` subfolder.
3. Reload open AI tabs. Open Personal Information Filter in AI from the Extensions menu and select **English** at the top. Korean is the initial setting. Chrome saves your preference locally. Reopen any existing file tools tab after switching.
4. To update, replace the files in the same folder and click **Reload** on the extension card. Reload the AI tabs too.

### Review a draft

Type `Contact test@example.com` in a supported chat and click the shield in the lower right. Check the highlighted values and choose **Apply masks**. The draft should now read `Contact [Email1]`. Review the entire draft before sending it yourself. **Go back** keeps the original draft. **Send as is**, when available, allows the original values through.

Drag the shield to move it. Open **Settings** next to it and choose **Protection → Shield position** to pick a corner or reset to **Bottom right (default)**. The position is saved locally across protected tabs.

Under **Protection**, toggle **AI filter** (prompts, input & requests) and **File review** (file picker, drag & paste) independently. Both are enabled by default and sync immediately across open tabs and the shield status. Choose **Standard**, **Social work** for additional case and care identifiers, or **Strict** to ignore exceptions and block incompletely scanned files. Add organization names and aliases to **Always block**, one per line. **Sites** lets you disable protection or grant access to optional sites. Reload affected tabs after changes.

### Restore a reply or save a copy

- In the same chat tab, open **Restore & files**, paste the reply and choose **Preview**. Check the restored text before copying. Reloading, closing or changing chats clears the mapping. Switching languages keeps existing placeholders. Secrets and high-risk numbers cannot be restored.
- Choose **Restore & files → Open file tools** to create a masked copy without uploading it. Check matches, unreadable sections and the preview before saving. Excel copies keep cell text only. PDF, HWP and image copies contain extracted text. Inspect the saved file before sharing it.
- Checks can miss text in images, unsupported formats and requests after site changes. A clean scan does not guarantee privacy. **Stats** stores counts on this device when enabled. [Privacy details in Korean](docs/PRIVACY.md).

## 문의 · Contact

[GitHub](https://github.com/kijung4290/personal-information-filter-in-ai) · [parkjuim90@naver.com](mailto:parkjuim90@naver.com)

오류를 알려 주실 때는 실제 개인정보 대신 가상의 예시를 사용해 주세요. Please use fictional data in bug reports.

## 개발
| 파일 | 하는 일 |
|---|---|
| `extension/detector.js` | 검출 규칙. [PII 쉴드](https://github.com/kijung4290/pii-shield)의 규칙 엔진을 바탕으로 만듦 |
| `extension/guard.js` | 전송·파일·붙여넣기·요청을 막는 본체 |
| `extension/network.js` | 페이지가 보내는 요청을 보내기 직전에 세움. 찾은 값이나 설정은 받지 않고 보내도 되는지만 받음 |
| `extension/background.js`, `hash.js` | 등록한 말을 암호화해 저장하는 금고지기와 지문 계산 |
| `extension/files.js` | 첨부 파일에서 글자 꺼내기(오피스·한글 문서) |
| `extension/reader.html`, `reader.js` | 외부 접속이 막힌 곳에서 PDF와 사진 읽기 |
| `extension/vendor/` | 외부 라이브러리와 라이선스 |
| `extension/review.js` | 모드별 기준, 가림·복원 계획과 통계 |
| `extension/files.html`, `file-page.js`, `export.js` | PC에서 가린 사본 만들기 |
| `extension/dialog.js` | 확인 창과 알림 |
| `extension/locale.js`, `extension/_locales/` | 화면 문구와 크롬 확장 정보 번역 |
| `extension/popup.*` | 설정 창 |

Windows에서 Node.js와 크롬이 필요합니다. 기본 검출과 가명·파일 왕복 시험은 브라우저 없이 실행할 수 있습니다.

```powershell
node tests/detector.test.mjs
node tests/review.test.mjs
npm ci --prefix tests
npm run build --prefix tests
node tests/chrome.test.mjs
node tests/features.test.mjs
node tests/popup.test.mjs
py -3 tools/package.py
```

브라우저 시험은 임시 프로필을 사용합니다. 리소스가 부족하면 `node tests/chrome.test.mjs --part=1`과 `--part=2`를 차례로 실행하세요. 패키지 생성에는 Python 3.9 이상과 Git이 필요합니다.

크롬 시험은 윈도우에 설치된 크롬으로 돌아갑니다. 대상 사이트의 요청을 가로채 시험용 화면으로 바꾸므로 AI 사이트에는 아무것도 보내지 않습니다. 시험에 나오는 이름과 번호는 모두 지어낸 것입니다.
