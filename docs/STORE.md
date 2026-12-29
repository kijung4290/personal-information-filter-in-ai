# 크롬 웹 스토어 제출 준비

## 패키지 요약

AI에 질문을 전송하기 전에 개인정보가 있는지 확인합니다. ChatGPT·Claude·Gemini에 입력한 글과 첨부 파일을 내 PC에서 검사하고, 이름·전화번호·이메일 등을 가릴 수 있습니다.

Check for personal data before sending prompts to ChatGPT, Claude or Gemini. Mask names, phone numbers and emails on your device.

[GitHub](https://github.com/kijung4290/personal-information-filter-in-ai) · [parkjuim90@naver.com](mailto:parkjuim90@naver.com)

## 등록 문구

**Personal Information Filter in AI**는 AI에 글이나 문서를 보내기 전에 이름·연락처·식별번호 같은 개인정보를 PC에서 찾습니다. 가릴 항목을 선택한 뒤 바뀐 문장을 확인할 수 있습니다. 업무에 필요한 경우 확장 창에 답변을 붙여 넣고 원래 이름을 복원할 수 있습니다.

기본 사이트는 ChatGPT·Claude·Gemini입니다. Copilot·Perplexity·Google AI Studio·NotebookLM·Grok은 사용자가 개별 허용할 수 있는 시험 기능입니다. 사이트의 변경이나 파일 형식에 따라 검사를 놓칠 수 있습니다. 지어낸 정보로 먼저 시험하세요.

## 제출 자료와 권한 설명

- 단일 목적은 AI에 전송하기 전 개인정보를 찾아 검토하고 가리는 것입니다.
- [개인정보 처리 안내](PRIVACY.md), [확인 창](dialog.png), [파일 사본](files.png)
- `storage`는 로컬 설정·암호화한 등록어·숫자 통계에, `unlimitedStorage`는 로컬 열쇠의 저장 공간 유지에 사용합니다.
- `scripting`은 사용자가 허용한 추가 사이트에 확장에 포함된 검사기를 등록하는 데 사용합니다. `optional_host_permissions`는 추가 사이트에만 적용합니다. 기본 세 서비스는 정적 스크립트를 사용합니다.
- 외부 실행 코드와 분석 서버가 없습니다. PDF·OCR용 코드와 인식 자료를 패키지에 포함합니다. 라이선스는 [외부 라이브러리 안내](../extension/vendor/README.md)를 참조하세요.

## 제출 전 점검

1. [개발 안내](../README.md#개발)에 따라 전체 시험을 실행합니다. 새 파일을 Git에 등록한 다음 `py -3 tools/package.py`를 실행하면 `dist/`에 매니페스트가 최상위에 있는 ZIP이 만들어집니다.
2. 새 브라우저 프로필에서 설치, 기존 버전에서 업데이트, 선택 권한 거절·허용·회수, 확장 재시작을 수동 확인합니다.
3. 실제 서비스의 허용된 환경에서 담당자가 지어낸 예시만으로 입력·전송 직전 취소·붙여넣기·첨부 취소를 수동 확인합니다. 자동 시험은 로컬 모의 화면에 한정합니다. 검증하지 않은 범위는 등록 문구와 README에 명시합니다.
4. 소유자의 지원 연락처와 개인정보 안내 공개 주소를 확인하고, 제출 시점의 [크롬 웹 스토어 게시 안내](https://developer.chrome.com/docs/webstore/publish)와 [이미지 규격](https://developer.chrome.com/docs/webstore/images)을 확인합니다. ZIP 작성만으로 스토어에 등록되지는 않습니다.
